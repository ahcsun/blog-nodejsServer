const multer = require("multer");
const path = require("path");

const filePath = path.resolve(__dirname, "../public/upload");

const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        cb(null, filePath);
    },
    filename: function (req, file, cb) {
        // 时间戳-6位随机字符.文件后缀
        const timeStamp = Date.now();
        const ramdomStr = Math.random().toString(36).slice(-6);
        const ext = path.extname(file.originalname);
        const filename = `${timeStamp}-${ramdomStr}${ext}`;
        cb(null, filename);
    },
});

const uploading = multer({
    storage,
    limits: {
        fileSize: 0.5 * 1024 * 1024,
    },
    fileFilter(req, file, cb) {
        //验证文件后缀名
        const extname = path.extname(file.originalname);
        const whitelist = [".jpg", ".jpeg", ".png", ".gif", ".webp"];
        if (whitelist.includes(extname)) {
        cb(null, true);
        } else {
        cb(new Error(`your ext name of ${extname} is not support`));
        }
    },
});

module.exports = {
    filePath,
    uploading,
    multer
};