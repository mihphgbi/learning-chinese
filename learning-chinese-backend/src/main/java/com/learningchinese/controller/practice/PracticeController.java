package com.learningchinese.controller.practice;

import jakarta.validation.Valid;

import com.learningchinese.dto.practice.CreateSessionRequest;
import com.learningchinese.dto.practice.SubmitAnswerRequest;
import com.learningchinese.service.practice.PracticeService;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/practice/sessions")
class PracticeController {

    private final PracticeService practiceService;

    PracticeController(PracticeService practiceService) {
        this.practiceService = practiceService;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    PracticeService.SessionView createSession(
            @AuthenticationPrincipal(expression = "name") String userId,
            @RequestBody(required = false) CreateSessionRequest request) {
        return practiceService.createSession(userId, request);
    }

    @GetMapping("/{id}")
    PracticeService.SessionView getSession(@PathVariable("id") long id,
            @AuthenticationPrincipal(expression = "name") String userId) {
        return practiceService.getSession(userId, id);
    }

    @PostMapping("/{id}/answers")
    PracticeService.AnswerResult submitAnswer(
            @PathVariable("id") long id,
            @AuthenticationPrincipal(expression = "name") String userId,
            @Valid @RequestBody SubmitAnswerRequest request) {
        return practiceService.submitAnswer(userId, id, request);
    }
}
