package com.learningchinese.admin.vocabulary;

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

import org.apache.commons.csv.CSVFormat;
import org.apache.commons.csv.CSVRecord;

final class VocabularyCsv {

    static final int MAX_ROWS = 1000;
    private static final Set<String> REQUIRED_COLUMNS = Set.of("hanzi", "pinyin", "meaning_vi");
    private static final Set<String> SUPPORTED_COLUMNS = Set.of("hanzi", "pinyin", "meaning_vi", "part_of_speech", "level", "level_id", "status");
    private static final Set<String> STATUSES = Set.of("DRAFT", "PUBLISHED");
    private static final CSVFormat FORMAT = CSVFormat.RFC4180.builder().setIgnoreEmptyLines(true).get();

    private VocabularyCsv() { }

    static List<Row> read(byte[] bytes, List<VocabularyLevel> levels) {
        String text;
        try {
            text = StandardCharsets.UTF_8.newDecoder().decode(ByteBuffer.wrap(bytes)).toString();
        } catch (CharacterCodingException exception) {
            throw new InvalidFile("Tệp CSV cần được lưu với mã hóa UTF-8.");
        }
        if (text.startsWith("\uFEFF")) text = text.substring(1);

        try (var records = FORMAT.parse(new StringReader(text))) {
            var iterator = records.iterator();
            if (!iterator.hasNext()) throw new InvalidFile("Tệp CSV chưa có tiêu đề.");

            var columns = columns(iterator.next());
            boolean useLevelId = columns.containsKey("level_id");
            Map<String, VocabularyLevel> levelsByValue = new HashMap<>();
            for (VocabularyLevel level : levels) {
                levelsByValue.put(useLevelId ? Short.toString(level.id()) : level.code().toUpperCase(Locale.ROOT), level);
            }

            List<Row> rows = new ArrayList<>();
            while (iterator.hasNext()) {
                var record = iterator.next();
                if (record.size() == 1 && record.get(0).isBlank()) continue;
                if (rows.size() == MAX_ROWS) throw new InvalidFile("Mỗi tệp CSV được chứa tối đa 1.000 dòng dữ liệu.");

                rows.add(row(record, columns, useLevelId ? "level_id" : "level", levelsByValue));
            }
            if (rows.isEmpty()) throw new InvalidFile("Tệp CSV chưa có dòng từ vựng.");
            return rows;
        } catch (IOException | UncheckedIOException exception) {
            throw new InvalidFile("Không đọc được tệp CSV. Hãy kiểm tra dấu phẩy và dấu ngoặc kép.");
        }
    }

    private static Map<String, Integer> columns(CSVRecord header) {
        Map<String, Integer> columns = new HashMap<>();
        for (int index = 0; index < header.size(); index++) {
            String name = header.get(index).strip().toLowerCase(Locale.ROOT);
            if (!SUPPORTED_COLUMNS.contains(name) || columns.putIfAbsent(name, index) != null) {
                throw new InvalidFile("Tiêu đề CSV chỉ nhận hanzi, pinyin, meaning_vi, part_of_speech, level hoặc level_id và status.");
            }
        }
        if (!columns.keySet().containsAll(REQUIRED_COLUMNS)) {
            throw new InvalidFile("Tệp CSV cần có các cột hanzi, pinyin và meaning_vi.");
        }
        if (columns.containsKey("level") && columns.containsKey("level_id")) {
            throw new InvalidFile("Chỉ dùng một trong hai cột level hoặc level_id.");
        }
        return columns;
    }

    private static Row row(CSVRecord source, Map<String, Integer> columns, String levelColumn, Map<String, VocabularyLevel> levels) {
        String hanzi = field(source, columns.get("hanzi"));
        String pinyin = field(source, columns.get("pinyin"));
        String meaningVi = field(source, columns.get("meaning_vi"));
        String partOfSpeech = field(source, columns.get("part_of_speech"));
        String levelValue = field(source, columns.get(levelColumn));
        VocabularyLevel level = levels.get(levelValue.toUpperCase(Locale.ROOT));
        String status = field(source, columns.get("status")).toUpperCase(Locale.ROOT);
        if (status.isEmpty()) status = "DRAFT";

        List<String> errors = new ArrayList<>();
        if (source.size() != columns.size()) errors.add("Số cột khác hàng tiêu đề.");
        if (hanzi.isEmpty() || hanzi.codePointCount(0, hanzi.length()) > 100) errors.add("Chữ Hán cần từ 1 đến 100 ký tự.");
        if (pinyin.isEmpty() || pinyin.codePointCount(0, pinyin.length()) > 255) errors.add("Pinyin cần từ 1 đến 255 ký tự.");
        if (meaningVi.isEmpty() || meaningVi.getBytes(StandardCharsets.UTF_8).length > 65535) errors.add("Nghĩa tiếng Việt cần có nội dung và tối đa 65.535 byte UTF-8.");
        if (partOfSpeech.codePointCount(0, partOfSpeech.length()) > 50) errors.add("Từ loại tối đa 50 ký tự.");
        if (!levelValue.isEmpty() && level == null) errors.add("Cấp độ không có trong danh mục HSK.");
        if (!STATUSES.contains(status)) errors.add("Trạng thái cần là DRAFT hoặc PUBLISHED.");

        return new Row(source.getRecordNumber(), hanzi, pinyin, meaningVi, partOfSpeech.isEmpty() ? null : partOfSpeech,
                level == null ? levelValue : level.code(), level == null ? null : level.id(), status, errors);
    }

    private static String field(CSVRecord record, Integer index) {
        return index != null && index < record.size() ? record.get(index).strip() : "";
    }

    record Row(long line, String hanzi, String pinyin, String meaningVi, String partOfSpeech, String level,
            Short levelId, String status, List<String> errors) { }

    static final class InvalidFile extends RuntimeException {
        InvalidFile(String message) {
            super(message);
        }
    }
}
