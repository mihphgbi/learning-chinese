package com.learningchinese.controller.lessons;

import com.learningchinese.model.lessons.LessonCatalog;
import com.learningchinese.model.lessons.VocabularyDeck;
import com.learningchinese.service.lessons.LessonService;

import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/lessons")
class LessonController {

    private final LessonService lessonService;

    LessonController(LessonService lessonService) {
        this.lessonService = lessonService;
    }

    @GetMapping
    LessonCatalog lessons(@AuthenticationPrincipal(expression = "name") String userId) {
        return lessonService.getCatalog(userId);
    }

    @GetMapping("/{id}/vocabulary")
    VocabularyDeck vocabulary(@PathVariable("id") long id,
            @AuthenticationPrincipal(expression = "name") String userId) {
        return lessonService.getVocabulary(userId, id);
    }
}
