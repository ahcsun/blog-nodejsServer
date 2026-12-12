const router = require("express").Router();
const { Auth } = require("@middlewares/auth");
const { uploading, multer } = require("@lib/upload");
const { UploadService } = require("@service/upload");
const auth = new Auth();

// 单文件上传
router.post("/upload", auth.hasAnyPermission(["content:create","content:update","category:update","system:settings","site:setting"]), (req, res, next) => {
  uploading.single("file")(req, res, async (err) => {
    if (err instanceof multer.MulterError) {
      return res.status(400).send({ code: 10030, msg: "文件最大不能超过5MB", data: null });
    }
    if (err) {
      return res.status(400).send({ code: 10030, msg: err.message, data: null });
    }
    if (!req.file) {
      return res.status(400).send({ code: 10030, msg: "未上传文件", data: null });
    }
    try {
      const type = req.query.type || "local";
      const result = await UploadService.upload(req.file, type);
      res.success(result);
    } catch (e) {
      next(e);
    }
  });
});

// 批量上传：一次最多 20 个文件
router.post("/upload/batch", auth.hasAnyPermission(["content:create","content:update","category:update","system:settings","site:setting"]), (req, res, next) => {
  uploading.array("files", 20)(req, res, async (err) => {
    if (err instanceof multer.MulterError) {
      return res.status(400).send({ code: 10030, msg: "文件最大不能超过5MB 或 文件数量超过20", data: null });
    }
    if (err) {
      return res.status(400).send({ code: 10030, msg: err.message, data: null });
    }
    if (!req.files || !req.files.length) {
      return res.status(400).send({ code: 10030, msg: "未上传文件", data: null });
    }
    try {
      const type = req.query.type || "local";
      const results = await UploadService.batchUpload(req.files, type);
      res.success(results);
    } catch (e) {
      next(e);
    }
  });
});

module.exports = router;