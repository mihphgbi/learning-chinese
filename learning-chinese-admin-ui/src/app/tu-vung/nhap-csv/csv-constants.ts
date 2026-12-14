export const CSV_MAX_FILE_SIZE = 1024 * 1024;

const template = [
  "\ufeffhanzi,pinyin,meaning_vi,part_of_speech,level,lesson,example_zh,example_vi",
  "书,shū,sách,Danh từ,HSK1,Từ vựng tổng hợp,我每天看书。,Tôi đọc sách mỗi ngày.",
  "学习,xuéxí,học tập,Động từ,,,,",
  "",
].join("\r\n");

export const CSV_TEMPLATE_URL = `data:text/csv;charset=utf-8,${encodeURIComponent(template)}`;
