const path = require("path");
const fs = require("fs");
const qiniu = require("qiniu");

class UploadService {
  static async localUpload(file) {
    // 返回相对路径，前端和 nginx 负责拼域名
    return { url: `/upload/${file.filename}`, type: "local" };
  }

  static async qiniuUpload(file) {
    const cfg = (global.config && global.config.qiniu) || {};
    if (!cfg.accessKey || !cfg.secretKey || !cfg.bucket || !cfg.domain) {
      try { fs.unlinkSync(file.path); } catch (e) {}
      throw new global.errs.ParametersException(
        "七牛云未配置：请在 config/index.js 配置 qiniu.accessKey/secretKey/bucket/domain"
      );
    }
    const mac = new qiniu.auth.digest.Mac(cfg.accessKey, cfg.secretKey);
    const putPolicy = new qiniu.rs.PutPolicy({ scope: cfg.bucket });
    const uploadToken = putPolicy.uploadToken(mac);
    const config = new qiniu.conf.Config();
    if (cfg.zone && qiniu.zone[cfg.zone]) config.zone = qiniu.zone[cfg.zone];
    const formUploader = new qiniu.form_up.FormUploader(config);
    const putExtra = new qiniu.form_up.PutExtra();
    const ext = path.extname(file.originalname);
    const key = `blog/${Date.now()}-${Math.random().toString(36).slice(2, 8)}${ext}`;
    return new Promise((resolve, reject) => {
      formUploader.putFile(uploadToken, key, file.path, putExtra, (err, respBody, respInfo) => {
        try { fs.unlinkSync(file.path); } catch (e) {}
        if (err) return reject(err);
        if (respInfo.statusCode === 200) {
          // 七牛返回的是完整 CDN 域名 URL，不走相对路径
          resolve({ url: `${cfg.domain}/${respBody.key}`, key: respBody.key, type: "qiniu" });
        } else {
          reject(new Error(`七牛上传失败: ${respInfo.statusCode}`));
        }
      });
    });
  }

  static async upload(file, type = "local") {
    if (type === "qiniu") return await UploadService.qiniuUpload(file);
    return await UploadService.localUpload(file);
  }

  // 批量上传：一次接收多个文件，顺序上传，失败不中断
  static async batchUpload(files, type = "local") {
    const results = [];
    for (const file of files) {
      try {
        const result = await UploadService.upload(file, type);
        results.push({ ...result, originalName: file.originalname, success: true });
      } catch (e) {
        results.push({ url: null, type, originalName: file.originalname, success: false, error: e.message });
      }
    }
    return results;
  }
}

module.exports = { UploadService };