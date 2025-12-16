const fs = require('fs');

const router = require('express').Router();
const { Auth } = require('@middlewares/auth');
const { FormatResult } = require('@lib/helper');
const { filePath, uploading, multer } = require('@lib/upload');
const auth = new Auth();
const fsobj = new FormatResult();

// 七牛云sdk
const qiniu = require('qiniu');
const ACCESS_KEY = 'UxXRnLJnRsC3AaEII661ZgPOtmcFeaXigeKbc85O';
const SECRET_KEY = '_5m492oDojUEH-hPt02JDFNmbU2VCpMZU8UY_inv';
const mac = new qiniu.auth.digest.Mac(ACCESS_KEY, SECRET_KEY); //创建配置对象


router.post("/upload", auth.m(auth.ADMIN),(req, res) => {

    uploading.single("file")(req, res, function (err) {
        if (err instanceof multer.MulterError) {
        // A Multer error occurred when uploading.
            res.json(fsobj.fail('文件最大不能超过500kb'));
        } else if (err) {
            res.json(fsobj.fail(err));
        // An unknown error occurred when uploading.
        } else {
           res.status(200).send(fsobj.json({
             url : `/upload/${req.file.filename}`
           }));
        }
    })
    
});

// 七牛云文件上传
router.post('/upload/qiniu', auth.m(auth.ADMIN), async (req, res) => {

    const config = new qiniu.conf.Config();

    const options = {scope: 'boblog-v2',expires: 7200};
   
    // 验证文件路径的有效性
    if (!fs.existsSync(filePath)) {
        console.error('指定的文件路径不存在，请检查！');
        process.exit(1);
    }
    
    if (!fs.statSync(filePath).isFile()) {
        console.error('提供的路径不是一个文件，请重新指定！');
        process.exit(1);
    }
                        
    // 配置Zone以确定服务区域
    // config.zone = qiniu.zone.Zone_z0;
    
    // 配置AccessKey和SecretKey
    // config.accessKey = '你的AccessKey';
    // config.secretKey = '你的SecretKey';
    
    // 如果是使用HTTPS访问七牛云存储服务，可以设置为true
    // config.useHttps = true;

    //创建BucketManager对象，用于进行上传、管理等操作
    const bucketManager = new qiniu.rs.BucketManager(mac);
    // 创建存储空间，如果空间已存在则忽略
    bucketManager.createBucket(options,function (respErr, respBody, respInfo) {
        if (respErr) {
            console.error('创建存储空间失败', respErr);
        } else {
            console.log('创建存储空间成功', respBody);
        }
    });

    // 创建一个上传队列
    const putPolicy = new qiniu.rs.PutPolicy(options); //创建一个上传策略
    const formUploader = new qiniu.form_up.FormUploader(config);
    const putExtra = new qiniu.form_up.PutExtra();
    const chunkSize = 1024 * 1024 * 4; // 每个分片大小为4MB
    const parts = Math.ceil(fs.statSync(filePath).size / chunkSize);
    const uploadState = { parts: parts, completeParts: 0 };
    const fileReader = fs.createReadStream(filePath);

    for (let i = 0; i < parts; i++) {
        const start = i * chunkSize;
        const end = (i + 1) * chunkSize;
        const chunkReader = fileReader.pipe(new stream.Readable({ start: start, end: end }));
        const key = 'your-key';
        const uploadToken = putPolicy.uploadToken(mac); //对策略进行签名，并获取上传凭证
        putExtra.progress = (uploadProgress) => {
            uploadState.completeParts += 1;
            console.log(`完成上传的分片数: ${uploadState.completeParts}/${parts}`);
            console.log(`当前线程上传进度：${uploadProgress.totalPercent}%`);
            // console
        };
        formUploader.put(uploadState, uploadToken, key, chunkReader, putExtra, (respErr, respBody, respInfo) => {
            if (respErr) {
                res.json(fmobj.fail(respErr));
                console.error('上传失败:', respErr);
            } else {
                res.status(200).send(fmobj.success('上传成功'));
                console.log('上传成功:', respBody);
            }
        });
    }
});

module.exports = router

