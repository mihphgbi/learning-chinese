package com.learningchinese.admin.vocabulary;

import java.util.List;
import java.util.Map;

import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/admin/vocabulary")
class VocabularyController {

    private static final int PAGE_SIZE = 20;
    private static final String UNKNOWN_LEVEL = "Cấp độ không có trong danh mục HSK.";
    private final VocabularyStore store;

    VocabularyController(VocabularyStore store) {
        this.store = store;
    }

    @GetMapping
    VocabularyPage list(@RequestParam(name = "page", defaultValue = "1") int requestedPage) {
        long total = store.count();
        int page = (int) Math.clamp(requestedPage, 1, Math.max(1, Math.ceilDiv(total, PAGE_SIZE)));
        return new VocabularyPage(store.list(PAGE_SIZE, (long) (page - 1) * PAGE_SIZE),
                store.levels(), page, PAGE_SIZE, total);
    }

    @PutMapping("/{id}/classification")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void updateClassification(@PathVariable("id") long id, @RequestBody Classification input) {
        String partOfSpeech = input.partOfSpeech() == null ? "" : input.partOfSpeech().strip();
        if (partOfSpeech.codePointCount(0, partOfSpeech.length()) > 50) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Từ loại tối đa 50 ký tự.");
        }
        if (input.levelId() != null && store.levels().stream().noneMatch(level -> level.id() == input.levelId())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, UNKNOWN_LEVEL);
        }

        try {
            if (!store.updateClassification(id, partOfSpeech.isEmpty() ? null : partOfSpeech, input.levelId())) {
                throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Không tìm thấy từ vựng.");
            }
        } catch (DataIntegrityViolationException exception) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, UNKNOWN_LEVEL, exception);
        }
    }

    @ExceptionHandler(ResponseStatusException.class)
    ResponseEntity<Map<String, String>> requestError(ResponseStatusException exception) {
        return ResponseEntity.status(exception.getStatusCode())
                .body(Map.of("message", exception.getReason()));
    }

    record Classification(String partOfSpeech, Short levelId) { }

    record VocabularyPage(List<VocabularyStore.Word> items, List<VocabularyLevel> levels, int page, int pageSize, long total) { }
}
