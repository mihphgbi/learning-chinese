SELECT content_sha256, imported_count
FROM vocabulary_import_receipts
WHERE request_id = ?
