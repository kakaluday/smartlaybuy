/**
 * Chrisco products are no longer sold on Smart Laybuy.
 * This importer is disabled so a scrape cannot put those rows back into
 * catalog.json or Hostinger MySQL.
 */
console.error("Chrisco imports are disabled. Smart Laybuy no longer sells Chrisco-sourced products.");
process.exit(1);
