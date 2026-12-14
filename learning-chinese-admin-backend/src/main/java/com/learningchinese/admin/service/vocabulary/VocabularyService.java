package com.learningchinese.admin.service.vocabulary;

import java.util.List;

import com.learningchinese.admin.dto.vocabulary.UpdateClassificationRequest;
import com.learningchinese.admin.dto.vocabulary.UpdateWordRequest;
import com.learningchinese.admin.model.vocabulary.VocabularyExample;
import com.learningchinese.admin.model.vocabulary.VocabularyLevel;
import com.learningchinese.admin.repository.vocabulary.VocabularyRepository;
import com.learningchinese.admin.repository.vocabulary.VocabularyRepository.Lesson;
import com.learningchinese.admin.repository.vocabulary.VocabularyRepository.LessonAssignment;
import com.learningchinese.admin.repository.vocabulary.VocabularyRepository.Word;

import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

@Service
public class VocabularyService {

    private static final int PAGE_SIZE = 20;
    private static final String UNKNOWN_LEVEL = "Cấp độ không có trong danh mục HSK.";
    private static final String INVALID_LESSON = "Bài khóa phải thuộc cấp độ đã chọn.";

    private final VocabularyRepository vocabularyRepository;

    VocabularyService(VocabularyRepository vocabularyRepository) {
        this.vocabularyRepository = vocabularyRepository;
    }

    public VocabularyPage list(int requestedPage) {
        long total = vocabularyRepository.count();
        int page = (int) Math.clamp(requestedPage, 1, Math.max(1, Math.ceilDiv(total, PAGE_SIZE)));
        return new VocabularyPage(vocabularyRepository.list(PAGE_SIZE, (long) (page - 1) * PAGE_SIZE),
                vocabularyRepository.levels(), vocabularyRepository.lessons(), page, PAGE_SIZE, total);
    }

    public void createLesson(short levelId, String title) {
        String normalized = title.strip();
        if (normalized.isEmpty() || normalized.codePointCount(0, normalized.length()) > 150) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Tên bài khóa cần từ 1 đến 150 ký tự.");
        }
        try {
            vocabularyRepository.createLesson(levelId, normalized);
        } catch (DuplicateKeyException exception) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Tên bài khóa đã có trong cấp độ này.", exception);
        } catch (DataIntegrityViolationException exception) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, UNKNOWN_LEVEL, exception);
        }
    }

    public void updateClassification(long id, UpdateClassificationRequest input) {
        updateWord(id, input.partOfSpeech(), input.levelId(), null, null);
    }

    public void updateWord(long id, UpdateWordRequest input) {
        updateWord(id, input.partOfSpeech(), input.levelId(), input.lesson(), input.example());
    }

    private void updateWord(long id, String partOfSpeech, Short levelId, LessonAssignment lesson, VocabularyExample example) {
        String normalized = partOfSpeech == null ? "" : partOfSpeech.strip();
        if (normalized.codePointCount(0, normalized.length()) > 50) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Từ loại tối đa 50 ký tự.");
        }
        if (levelId != null && vocabularyRepository.levels().stream().noneMatch(level -> level.id() == levelId)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, UNKNOWN_LEVEL);
        }
        Long lessonId = lesson == null ? null : lesson.id();
        if (lessonId != null && (lessonId <= 0 || levelId == null)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, INVALID_LESSON);
        }
        if (example != null) {
            String error = example.validationError();
            if (error != null) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, error);
        }

        try {
            if (!vocabularyRepository.update(id, normalized.isEmpty() ? null : normalized, levelId, lesson, example)) {
                throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Không tìm thấy từ vựng.");
            }
        } catch (DataIntegrityViolationException exception) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, lessonId == null ? UNKNOWN_LEVEL : INVALID_LESSON, exception);
        }
    }

    public record VocabularyPage(List<Word> items, List<VocabularyLevel> levels,
            List<Lesson> lessons, int page, int pageSize, long total) { }
}
