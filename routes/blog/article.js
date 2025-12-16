const router = require('express').Router();

const { ArticleValidator, PositiveIdParamsValidator } = require('@validators/blog/article');

const { ArticleDao } = require('@service/blog/article');
const { CommentDao } = require('@service/blog/comment');

const { Auth } = require('@middlewares/auth');
const { FormatResult } = require('@lib/helper');
const { uploading } = require('@lib/upload');

const auth = new Auth();
const fmobj = new FormatResult();


/**
 * 创建文章
 */
router.post('/article/create', auth.m(auth.ADMIN), uploading.single('img'), async (req, res) => {
    // 通过验证器校验参数是否通过
    const v = await new ArticleValidator(false).validate(req);
    await v.checkCategoryById();
    await v.checkArticleByname();
    // 创建文章
    await ArticleDao.create(v, req.auth.uid);
    res.status(200).send(fmobj.success("创建文章成功"));
});

/**
 * 删除文章
 */
router.delete('/article/del', auth.m(auth.ADMIN), async (req, res) => {
    // 通过验证器校验参数是否通过
    const v = await new PositiveIdParamsValidator().validate(req);
    await v.checkArticleById();
    // 删除文章
    await ArticleDao.destroy(v.data.body.id);
    res.status(200).send(fmobj.success("删除文章成功"));
})

/**
 * 更新文章
 */
router.put('/article/update', auth.m(auth.ADMIN), async (req, res) => {
    // 通过验证器校验参数是否通过
    const v = await new ArticleValidator().validate(req);
    await v.checkArticleById();
    await v.checkCategoryById();
    await v.checkArticleNeIdToName();
    // 更新文章
    await ArticleDao.update(v, req.auth.uid);
    res.status(200).send(fmobj.success('更新文章成功'));
});

/**
 * 获取文章列表
 */
router.get('/article/getData', async (req, res) => {
    const data = await ArticleDao.list(req.query);
    res.status(200).send(fmobj.json(data));
});

/**
 * 查询文章详情
 */
router.get('/article/detail', async (req, res) => {
    const id = req.query.id;
    // 查询文章
    const data = await ArticleDao.detail(id);

    // 获取关联此文章的评论列表
    const [commentError, commentData] = await CommentDao.targetComment({
        article_id: id
    })

    if (!commentError) {
        data.article_comment = commentData
    }
    // 更新文章浏览
    await ArticleDao.updateBrowse(id, ++data.browse);
    // 返回结果
    res.status(200).send(fmobj.json(data));

})

module.exports = router;