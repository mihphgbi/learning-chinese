package com.learningchinese.admin.controller.vocabulary;

import java.io.IOException;
import java.util.UUID;

import com.learningchinese.admin.service.vocabulary.VocabularyImportService;
import com.learningchinese.admin.service.vocabulary.VocabularyImportService.ImportResult;
import com.learningchinese.admin.service.vocabulary.VocabularyImportService.Preview;

import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping("/api/admin/vocabulary")
class VocabularyImportController {

    private final VocabularyImportService vocabularyImportService;

    VocabularyImportController(VocabularyImportService vocabularyImportService) {
        this.vocabularyImportService = vocabularyImportService;
    }

    @PostMapping(path = "/preview", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    Preview preview(@RequestParam("file") MultipartFile file) throws IOException {
        return vocabularyImportService.preview(file);
    }

    @PostMapping(path = "/import", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    ImportResult importFile(@RequestParam("file") MultipartFile file, @RequestParam("importId") UUID importId) throws IOException {
        return vocabularyImportService.importFile(file, importId);
    }
}
