package com.learningchinese.admin.vocabulary;

import java.io.IOException;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.HexFormat;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import org.springframework.dao.DuplicateKeyException;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping("/api/admin/vocabulary")
class VocabularyImportController {

    private final VocabularyImportStore store;
    private final VocabularyStore vocabulary;

    VocabularyImportController(VocabularyImportStore store, VocabularyStore vocabulary) {
        this.store = store;
        this.vocabulary = vocabulary;
    }

    @PostMapping(path = "/preview", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    Preview preview(@RequestParam("file") MultipartFile file) throws IOException {
        var rows = VocabularyCsv.read(file.getBytes(), vocabulary.levels());
        long invalidCount = rows.stream().filter(row -> !row.errors().isEmpty()).count();
        return new Preview(UUID.randomUUID(), rows, invalidCount);
    }

    @PostMapping(path = "/import", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    ImportResult importFile(@RequestParam("file") MultipartFile file, @RequestParam("importId") UUID importId) throws IOException {
        byte[] bytes = file.getBytes();
        String hash = hash(bytes);
        var receipt = store.receipt(importId);
        if (receipt.isPresent()) return existingResult(receipt.get(), hash);

        var rows = VocabularyCsv.read(bytes, vocabulary.levels());
        if (rows.stream().anyMatch(row -> !row.errors().isEmpty())) {
            throw new VocabularyCsv.InvalidFile("Tệp còn dòng lỗi. Hãy sửa tệp rồi xem trước lại.");
        }

        try {
            store.insert(importId, hash, rows);
            return new ImportResult(rows.size());
        } catch (DuplicateKeyException exception) {
            // Another request may have completed the same import while this file was being validated.
            return existingResult(store.receipt(importId).orElseThrow(() -> exception), hash);
        }
    }

    private static ImportResult existingResult(VocabularyImportStore.Receipt receipt, String hash) {
        if (!receipt.hash().equals(hash)) {
            throw new VocabularyCsv.InvalidFile("Mã nhập đã dùng cho tệp khác. Hãy xem trước tệp mới.");
        }
        return new ImportResult(receipt.count());
    }

    private static String hash(byte[] bytes) {
        try {
            return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(bytes));
        } catch (NoSuchAlgorithmException exception) {
            throw new IllegalStateException(exception);
        }
    }

    @ExceptionHandler(VocabularyCsv.InvalidFile.class)
    @ResponseStatus(HttpStatus.BAD_REQUEST)
    Map<String, String> invalidFile(VocabularyCsv.InvalidFile exception) {
        return Map.of("message", exception.getMessage());
    }

    record Preview(UUID importId, List<VocabularyCsv.Row> rows, long invalidCount) { }

    record ImportResult(int importedCount) { }
}
