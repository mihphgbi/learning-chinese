import process from "node:process";

const [major, minor] = process.versions.node.split(".").map(Number);
const supported = (major === 22 && minor >= 13) || major >= 24;

if (!supported) {
  process.stderr.write(
    `Frontend cần Node.js 22.13+ (dòng 22) hoặc 24 trở lên. Terminal đang dùng Node.js ${process.versions.node}.\n`,
  );
  process.exitCode = 1;
}
