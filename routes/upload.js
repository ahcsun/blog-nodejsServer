const router = require("express").Router();
const { Auth } = require("@middlewares/auth");
const { uploading, multer } = require("@lib/upload");
const { UploadService } = require("@service/upload");
const auth = new Auth();

router.post("/upload", auth.m(), (req, res, next) => {
  uploading.single("file")(req, res, async (err) => {
    if (err instanceof multer.MulterError) {
      return res.status(400).send({ code: 10030, msg: "文件最大不能超过500kb", data: null });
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

module.exports = router;