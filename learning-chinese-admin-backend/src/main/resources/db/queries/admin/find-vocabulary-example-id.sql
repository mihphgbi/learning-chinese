SELECT example_sentence_id
FROM vocabulary
WHERE id = ? AND example_sentence_id IS NOT NULL
