package com.learningchinese.admin.service.vocabulary;

import java.io.IOException;
import java.io.StringReader;
import java.io.UncheckedIOException;
import java.nio.ByteBuffer;
import java.nio.charset.CharacterCodingException;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;

import com.learningchinese.admin.exception.InvalidVocabularyFileException;
import com.learningchinese.admin.model.vocabulary.VocabularyExample;
import com.learningchinese.admin.model.vocabulary.VocabularyImportRow;
import com.learningchinese.admin.model.vocabulary.VocabularyLevel;
import com.learningchinese.admin.repository.vocabulary.VocabularyRepository;

import org.apache.commons.csv.CSVFormat;
import org.apache.commons.csv.CSVRecord;

final class VocabularyCsv {

    static final int MAX_ROWS = 1000;
    private static final Set<String> REQUIRED_COLUMNS = Set.of("hanzi", "pinyin", "meaning_vi");
    private static final Set<String> SUPPORTED_COLUMNS = Set.of(
            "hanzi", "pinyin", "meaning_vi", "part_of_speech", "level", "level_id", "lesson", "status", "example_zh", "example_vi");
    private static final CSVFormat FORMAT = CSVFormat.RFC4180.builder().setIgnoreEmptyLines(true).get();

    private VocabularyCsv() { }

    static List<VocabularyImportRow> read(byte[] bytes, List<VocabularyLevel> levels,
            List<VocabularyRepository.Lesson> lessons) {
        String text;
        try {
            text = StandardCharsets.UTF_8.newDecoder().decode(ByteBuffer.wrap(bytes)).toString();
        } catch (CharacterCodingException exception) {
            throw new InvalidVocabularyFileException("Tệp CSV cần được lưu với mã hóa UTF-8.", exception);
        }
        if (text.startsWith("\uFEFF")) text = text.substring(1);

        try (var records = FORMAT.parse(new StringReader(text))) {
            var iterator = records.iterator();
            if (!iterator.hasNext()) throw new InvalidVocabularyFileException("Tệp CSV chưa có tiêu đề.");

            var columns = columns(iterator.next());
            boolean useLevelId = columns.containsKey("level_id");
            Map<String, VocabularyLevel> levelsByValue = new HashMap<>();
            for (VocabularyLevel level : levels) {
                levelsByValue.put(useLevelId ? Short.toString(level.id()) : level.code().toUpperCase(Locale.ROOT), level);
            }
            Map<LessonKey, Long> lessonIds = new HashMap<>();
            for (var lesson : lessons) {
                lessonIds.put(new LessonKey(lesson.levelId(), lesson.title()), Long.valueOf(lesson.id()));
            }

            List<VocabularyImportRow> rows = new ArrayList<>();
            while (iterator.hasNext()) {
                var record = iterator.next();
                if (record.size() == 1 && record.get(0).isBlank()) continue;
                if (rows.size() == MAX_ROWS) {
                    throw new InvalidVocabularyFileException("Mỗi tệp CSV được chứa tối đa 1.000 dòng dữ liệu.");
                }

                rows.add(row(record, columns, useLevelId ? "level_id" : "level", levelsByValue, lessonIds));
            }
            if (rows.isEmpty()) throw new InvalidVocabularyFileException("Tệp CSV chưa có dòng từ vựng.");
            return rows;
        } catch (IOException | UncheckedIOException exception) {
            throw new InvalidVocabularyFileException(
                    "Không đọc được tệp CSV. Hãy kiểm tra dấu phẩy và dấu ngoặc kép.", exception);
        }
    }

    private static Map<String, Integer> columns(CSVRecord header) {
        Map<String, Integer> columns = new HashMap<>();
        for (int index = 0; index < header.size(); index++) {
            String name = header.get(index).strip().toLowerCase(Locale.ROOT);
            if (!SUPPORTED_COLUMNS.contains(name) || columns.putIfAbsent(name, index) != null) {
                throw new InvalidVocabularyFileException("Tiêu đề CSV chỉ nhận hanzi, pinyin, meaning_vi, part_of_speech, level hoặc level_id, lesson, status, example_zh và example_vi.");
            }
        }
        if (!columns.keySet().containsAll(REQUIRED_COLUMNS)) {
            throw new InvalidVocabularyFileException("Tệp CSV cần có các cột hanzi, pinyin và meaning_vi.");
        }
        if (columns.containsKey("level") && columns.containsKey("level_id")) {
            throw new InvalidVocabularyFileException("Chỉ dùng một trong hai cột level hoặc level_id.");
        }
        return columns;
    }

    private static VocabularyImportRow row(CSVRecord source, Map<String, Integer> columns, String levelColumn,
            Map<String, VocabularyLevel> levels, Map<LessonKey, Long> lessonIds) {
        String hanzi = field(source, columns.get("hanzi"));
        String pinyin = field(source, columns.get("pinyin"));
        String meaningVi = field(source, columns.get("meaning_vi"));
        String partOfSpeech = field(source, columns.get("part_of_speech"));
        String levelValue = field(source, columns.get(levelColumn));
        VocabularyLevel level = levels.get(levelValue.toUpperCase(Locale.ROOT));
        String lesson = field(source, columns.get("lesson"));
        Long lessonId = null;
        var example = new VocabularyExample(field(source, columns.get("example_zh")),
                field(source, columns.get("example_vi")));
        List<String> errors = new ArrayList<>();
        if (source.size() != columns.size()) errors.add("Số cột khác hàng tiêu đề.");
        if (hanzi.isEmpty() || hanzi.codePointCount(0, hanzi.length()) > 100) errors.add("Chữ Hán cần từ 1 đến 100 ký tự.");
        if (pinyin.isEmpty() || pinyin.codePointCount(0, pinyin.length()) > 255) errors.add("Pinyin cần từ 1 đến 255 ký tự.");
        if (meaningVi.isEmpty() || meaningVi.getBytes(StandardCharsets.UTF_8).length > 65535) errors.add("Nghĩa tiếng Việt cần có nội dung và tối đa 65.535 byte UTF-8.");
        if (partOfSpeech.codePointCount(0, partOfSpeech.length()) > 50) errors.add("Từ loại tối đa 50 ký tự.");
        if (!levelValue.isEmpty() && level == null) errors.add("Cấp độ không có trong danh mục HSK.");
        if (!lesson.isEmpty()) {
            if (levelValue.isEmpty()) errors.add("Hãy nhập cấp độ HSK khi điền bài khóa.");
            if (level != null) {
                lessonId = lessonIds.get(new LessonKey(level.id(), lesson));
                if (lessonId == null) errors.add("Không tìm thấy bài khóa trong " + level.code() + ". Hãy kiểm tra tên bài đã tạo.");
            }
        }
        if (!example.isEmpty()) {
            String exampleError = example.validationError();
            if (exampleError != null) errors.add(exampleError);
        }
        // Older templates include a status column. Imports always publish the vocabulary.
        return new VocabularyImportRow(source.getRecordNumber(), hanzi, pinyin, meaningVi, partOfSpeech.isEmpty() ? null : partOfSpeech,
                level == null ? levelValue : level.code(), level == null ? null : level.id(),
                lesson.isEmpty() ? null : lesson, lessonId, "PUBLISHED",
                example.isEmpty() ? null : example, errors);
    }

    private static String field(CSVRecord record, Integer index) {
        return index != null && index < record.size() ? record.get(index).strip() : "";
    }

    private record LessonKey(short levelId, String title) { }

}
