import fs from "fs";
import path from "path";

const ZIP_PATH =
  process.env.ZIP_PATH ?? "C:\\Users\\vaing\\Projects\\smartlaybuy-hostinger.zip";
const AUTH_URL =
  process.argv[2] ??
  process.env.HOSTINGER_AUTH_URL ??
  "https://srv1410-files.hstgr.io/rest/auth?token=9342a5efc56d0b894a49b21648d5c9bb86d6c2efcd5f86efbf146d4e3a878ad8";
const FILES_BASE = "https://srv1410-files.hstgr.io/rest";
const UPLOAD_DIR = "public_html";
const ARCHIVE_NAME = "smartlaybuy-hostinger.zip";

const DEPLOY_URL =
  "https://hpanel.hostinger.com/api/wh-api/api/hapi/v1/accounts/u600421542/vhosts/smartlaybuy.com/nodejs/builds";

function b64(value) {
  return Buffer.from(value, "utf8").toString("base64");
}

function pickAuthHeaders(data) {
  const headers = {};
  if (!data || typeof data !== "object") return headers;

  // Hostinger/filebrowser commonly returns X-Auth JWT after rest auth exchange.
  const directAuth =
    data["X-Auth"] ??
    data["x-auth"] ??
    data.token ??
    data.jwt ??
    data.authToken;
  if (typeof directAuth === "string") {
    headers["X-Auth"] = directAuth;
  }

  const nested = [data.headers, data.authHeaders, data.auth];
  for (const candidate of nested) {
    if (!candidate || typeof candidate !== "object") continue;
    for (const [key, value] of Object.entries(candidate)) {
      if (typeof value !== "string") continue;
      if (key === "endpoint" || key === "token" || key === "expires") continue;
      headers[key] = value;
    }
  }

  return headers;
}

async function getRestAuth() {
  const res = await fetch(AUTH_URL, {
    headers: {
      Accept: "application/json, text/plain, */*",
      "User-Agent":
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
    },
  });
  const text = await res.text();

  if (res.status === 403) {
    throw new Error(
      `Auth token rejected (403). Hostinger file-browser tokens are short-lived; open File Manager in hPanel and pass a fresh auth URL: node scripts/tus-upload-hostinger.mjs "<auth-url>"`,
    );
  }

  let json;
  try {
    json = JSON.parse(text);
  } catch {
    // Some deployments return a raw JWT string from /rest/auth.
    if (res.ok && text.includes(".") && text.split(".").length === 3) {
      return {
        status: res.status,
        endpoint: null,
        authHeaders: { "X-Auth": text.trim() },
        raw: text.trim(),
      };
    }
    throw new Error(`Auth response not JSON (${res.status}): ${text.slice(0, 500)}`);
  }

  const data = json.data ?? json;
  const endpoint = data.endpoint ?? json.endpoint;
  if (!endpoint) {
    throw new Error(`Missing endpoint in auth response: ${text.slice(0, 500)}`);
  }

  return {
    status: res.status,
    endpoint,
    authHeaders: pickAuthHeaders(data),
    raw: json,
  };
}

async function createTusUpload({ tusCreateUrl, fileSize, authHeaders }) {
  const metadata = [
    `filename ${b64(ARCHIVE_NAME)}`,
    `filetype ${b64("application/zip")}`,
  ].join(",");

  const headers = {
    "Tus-Resumable": "1.0.0",
    "Upload-Length": String(fileSize),
    "Upload-Metadata": metadata,
    ...authHeaders,
  };

  const res = await fetch(tusCreateUrl, {
    method: "POST",
    headers,
  });

  const location = res.headers.get("Location");
  const body = await res.text();

  return {
    status: res.status,
    location,
    body,
    headers: Object.fromEntries(res.headers.entries()),
  };
}

async function patchTusUpload({ uploadUrl, fileBuffer, authHeaders }) {
  const headers = {
    "Tus-Resumable": "1.0.0",
    "Upload-Offset": "0",
    "Content-Type": "application/offset+octet-stream",
    "Content-Length": String(fileBuffer.length),
    ...authHeaders,
  };

  const res = await fetch(uploadUrl, {
    method: "PATCH",
    headers,
    body: fileBuffer,
  });

  const body = await res.text();
  return {
    status: res.status,
    uploadOffset: res.headers.get("Upload-Offset"),
    body,
  };
}

async function triggerDeploy() {
  const payloads = [
    {
      nodeVersion: 20,
      appType: "next",
      outputDirectory: ".next",
      buildScript: "build",
      packageManager: "npm",
      sourceType: "archive",
      sourceOptions: { archivePath: ARCHIVE_NAME },
    },
    {
      nodeVersion: 20,
      appType: "next",
      outputDirectory: ".next",
      buildScript: "build",
      packageManager: "npm",
      sourceType: "archive",
      sourceOptions: { archivePath: `${UPLOAD_DIR}/${ARCHIVE_NAME}` },
    },
    {
      nodeVersion: 20,
      appType: "next",
      outputDirectory: ".next",
      buildScript: "build",
      packageManager: "npm",
      sourceType: "archive",
      archive_path: `${UPLOAD_DIR}/${ARCHIVE_NAME}`,
    },
  ];

  const attempts = [];
  for (const payload of payloads) {
    const res = await fetch(DEPLOY_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify(payload),
    });

    const text = await res.text();
    let body;
    try {
      body = JSON.parse(text);
    } catch {
      body = text;
    }

    attempts.push({ status: res.status, ok: res.ok, payload, body });
    if (res.ok) {
      return { triggered: true, status: res.status, body, attempts };
    }
  }

  return {
    triggered: false,
    status: attempts[0]?.status,
    body: attempts[0]?.body,
    attempts,
  };
}

async function main() {
  const result = {
    upload: { success: false },
    deploy: { triggered: false },
  };

  if (!fs.existsSync(ZIP_PATH)) {
    throw new Error(`ZIP not found: ${ZIP_PATH}`);
  }

  const fileBuffer = fs.readFileSync(ZIP_PATH);
  const fileSize = fileBuffer.length;
  console.log(`ZIP: ${ZIP_PATH} (${fileSize} bytes)`);

  console.log("Step 1: REST auth...");
  let auth;
  try {
    auth = await getRestAuth();
    console.log("Auth status:", auth.status);
    console.log("Endpoint:", auth.endpoint);
    console.log("Auth headers:", Object.keys(auth.authHeaders));
  } catch (err) {
    result.upload = {
      success: false,
      authStatus: 403,
      error: err.message,
      archiveName: ARCHIVE_NAME,
      fileSize,
    };
    console.error("Auth failed:", err.message);

    console.log("Step 4: Trigger deploy (no cookies)...");
    try {
      const deploy = await triggerDeploy();
      result.deploy = {
        triggered: deploy.triggered,
        status: deploy.status,
        body: deploy.body,
        attempts: deploy.attempts?.map(({ status, body }) => ({ status, body })),
      };
      console.log("Deploy status:", deploy.status);
      console.log("Deploy body:", JSON.stringify(deploy.body).slice(0, 500));
    } catch (deployErr) {
      result.deploy = { triggered: false, error: deployErr.message };
    }

    printSummary(result);
    process.exit(1);
  }

  const tusBase = `${FILES_BASE}/${auth.endpoint}/api/tus`;
  const tusCreateUrl = `${tusBase}/${UPLOAD_DIR}`;
  console.log("TUS create URL:", tusCreateUrl);

  console.log("Step 2: Create TUS upload...");
  const create = await createTusUpload({
    tusCreateUrl,
    fileSize,
    authHeaders: auth.authHeaders,
  });
  console.log("Create status:", create.status);
  console.log("Location:", create.location);
  if (create.body) console.log("Create body:", create.body.slice(0, 300));

  if (!create.location) {
    result.upload = {
      success: false,
      createStatus: create.status,
      error: create.body || "Missing Location header",
    };
    printSummary(result);
    process.exit(1);
  }

  const uploadUrl = create.location.startsWith("http")
    ? create.location
    : new URL(create.location, tusCreateUrl).href;

  console.log("Step 3: PATCH upload bytes...");
  const patch = await patchTusUpload({
    uploadUrl,
    fileBuffer,
    authHeaders: auth.authHeaders,
  });
  console.log("Patch status:", patch.status);
  console.log("Upload-Offset:", patch.uploadOffset);
  if (patch.body) console.log("Patch body:", patch.body.slice(0, 300));

  const uploadOk = patch.status === 204 || patch.status === 200;
  result.upload = {
    success: uploadOk,
    createStatus: create.status,
    patchStatus: patch.status,
    uploadUrl,
    archiveName: ARCHIVE_NAME,
    fileSize,
  };

  if (!uploadOk) {
    printSummary(result);
    process.exit(1);
  }

  console.log("Step 4: Trigger deploy (no cookies)...");
  try {
    const deploy = await triggerDeploy();
    result.deploy = {
      triggered: deploy.triggered,
      status: deploy.status,
      body: deploy.body,
      attempts: deploy.attempts?.map(({ status, body }) => ({ status, body })),
    };
    console.log("Deploy status:", deploy.status);
    console.log("Deploy body:", JSON.stringify(deploy.body).slice(0, 500));
  } catch (err) {
    result.deploy = {
      triggered: false,
      error: err.message,
    };
    console.log("Deploy error:", err.message);
  }

  printSummary(result);
}

function printSummary(result) {
  console.log("\n=== SUMMARY ===");
  console.log(JSON.stringify(result, null, 2));
}

main().catch((err) => {
  console.error("Fatal:", err);
  process.exit(1);
});
