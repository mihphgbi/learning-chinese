package com.learningchinese.admin.service.vocabulary;

import java.io.IOException;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.HexFormat;
import java.util.List;
import java.util.UUID;

import com.learningchinese.admin.exception.InvalidVocabularyFileException;
import com.learningchinese.admin.model.vocabulary.VocabularyImportRow;
import com.learningchinese.admin.repository.vocabulary.VocabularyImportRepository;
import com.learningchinese.admin.repository.vocabulary.VocabularyRepository;

import org.springframework.dao.DuplicateKeyException;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

@Service
public class VocabularyImportService {

    private final VocabularyImportRepository vocabularyImportRepository;
    private final VocabularyRepository vocabularyRepository;

    VocabularyImportService(VocabularyImportRepository vocabularyImportRepository,
            VocabularyRepository vocabularyRepository) {
        this.vocabularyImportRepository = vocabularyImportRepository;
        this.vocabularyRepository = vocabularyRepository;
    }

    public Preview preview(MultipartFile file) throws IOException {
        var rows = read(file.getBytes());
        long invalidCount = rows.stream().filter(row -> !row.errors().isEmpty()).count();
        return new Preview(UUID.randomUUID(), rows, invalidCount);
    }

    public ImportResult importFile(MultipartFile file, UUID importId) throws IOException {
        byte[] bytes = file.getBytes();
        String hash = hash(bytes);
        var receipt = vocabularyImportRepository.receipt(importId);
        if (receipt.isPresent()) return existingResult(receipt.get(), hash);

        var rows = read(bytes);
        if (rows.stream().anyMatch(row -> !row.errors().isEmpty())) {
            throw new InvalidVocabularyFileException("Tệp còn dòng lỗi. Hãy sửa tệp rồi xem trước lại.");
        }

        try {
            vocabularyImportRepository.insert(importId, hash, rows);
            return new ImportResult(rows.size());
        } catch (DuplicateKeyException exception) {
            // Another request may have completed the same import while this file was being validated.
            return existingResult(vocabularyImportRepository.receipt(importId).orElseThrow(() -> exception), hash);
        }
    }

    private List<VocabularyImportRow> read(byte[] bytes) {
        return VocabularyCsv.read(bytes, vocabularyRepository.levels(), vocabularyRepository.lessons());
    }

    private static ImportResult existingResult(VocabularyImportRepository.Receipt receipt, String hash) {
        if (!receipt.hash().equals(hash)) {
            throw new InvalidVocabularyFileException("Mã nhập đã dùng cho tệp khác. Hãy xem trước tệp mới.");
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

    public record Preview(UUID importId, List<VocabularyImportRow> rows, long invalidCount) { }

    public record ImportResult(int importedCount) { }
}
