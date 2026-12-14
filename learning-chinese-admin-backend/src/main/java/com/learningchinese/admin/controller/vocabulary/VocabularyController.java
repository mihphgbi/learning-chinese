package com.learningchinese.admin.controller.vocabulary;

import com.learningchinese.admin.dto.vocabulary.UpdateClassificationRequest;
import com.learningchinese.admin.dto.vocabulary.UpdateWordRequest;
import com.learningchinese.admin.service.vocabulary.VocabularyService;
import com.learningchinese.admin.service.vocabulary.VocabularyService.VocabularyPage;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/admin/vocabulary")
class VocabularyController {

    private final VocabularyService vocabularyService;

    VocabularyController(VocabularyService vocabularyService) {
        this.vocabularyService = vocabularyService;
    }

    @GetMapping
    VocabularyPage list(@RequestParam(name = "page", defaultValue = "1") int requestedPage) {
        return vocabularyService.list(requestedPage);
    }

    @PostMapping("/lessons")
    @ResponseStatus(HttpStatus.CREATED)
    void createLesson(@RequestParam("levelId") short levelId, @RequestParam("title") String title) {
        vocabularyService.createLesson(levelId, title);
    }

    @PutMapping("/{id}/classification")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void updateClassification(@PathVariable("id") long id, @RequestBody UpdateClassificationRequest input) {
        vocabularyService.updateClassification(id, input);
    }

    @PutMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void updateWord(@PathVariable("id") long id, @RequestBody UpdateWordRequest input) {
        vocabularyService.updateWord(id, input);
    }
}
