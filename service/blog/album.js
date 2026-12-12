const { Op } = require("sequelize");
const { Album } = require("@models/blog/album");
const { PhotoGroup } = require("@models/blog/photoGroup");
const { Photo } = require("@models/blog/photo");
const { User } = require("@models/user");

class AlbumDao {
  static async create(data) {
    return await Album.create(data);
  }
  static async update(id, data) {
    const album = await Album.findByPk(id);
    if (!album) throw new global.errs.NotFound("相册不存在");
    return await album.update(data);
  }
  static async destroy(id) {
    const album = await Album.findByPk(id);
    if (!album) throw new global.errs.NotFound("相册不存在");
    await Photo.destroy({ where: { album_id: id } });
    await PhotoGroup.destroy({ where: { album_id: id } });
    return await album.destroy();
  }
  static async findById(id) {
    // unscoped：默认 scope 会排除 created_at，相册详情需要它
    const album = await Album.unscoped().findByPk(id, {
      // 和列表统一：unscoped 后显式排除 updated_at/deleted_at，保留 created_at
      attributes: { exclude: ["updated_at", "deleted_at"] },
      include: [{ model: User, as: "author", attributes: ["id", "username"] }],
    });
    if (!album) throw new global.errs.NotFound("相册不存在");
    return album;
  }
  static async list(query = {}) {
    const { page = 1, page_size = 10, keyword } = query;
    const filter = {};
    if (keyword) filter.title = { [Op.like]: `%${keyword}%` };
    const result = await Album.unscoped().findAndCountAll({
      where: filter,
      limit: +page_size,
      offset: (page - 1) * page_size,
      order: [["id", "DESC"]],
      include: [{ model: User, as: "author", attributes: ["id", "username"] }],
      attributes: { exclude: ["updated_at", "deleted_at"] }, // 覆盖 defaultScope，保留 created_at
      distinct: true,
    });
    const ids = result.rows.map((r) => r.id);
    const counts = ids.length
      ? await Photo.findAll({
          attributes: ["album_id", [Photo.sequelize.fn("COUNT", Photo.sequelize.col("id")), "count"]],
          where: { album_id: { [Op.in]: ids } },
          group: ["album_id"],
          raw: true,
        })
      : [];
    const map = {};
    counts.forEach((c) => (map[c.album_id] = +c.count));
    return {
      list: result.rows.map((r) => ({ ...r.toJSON(), photoCount: map[r.id] || 0 })),
      meta: {
        current_page: +page,
        per_page: +page_size,
        total: result.count,
        total_pages: Math.ceil(result.count / page_size),
      },
    };
  }
}

class PhotoGroupDao {
  static async create(data) {
    return await PhotoGroup.create(data);
  }
  static async update(id, data) {
    const group = await PhotoGroup.findByPk(id);
    if (!group) throw new global.errs.NotFound("照片组不存在");
    return await group.update(data);
  }
  static async destroy(id) {
    const group = await PhotoGroup.findByPk(id);
    if (!group) throw new global.errs.NotFound("照片组不存在");
    await Photo.destroy({ where: { group_id: id } });
    return await group.destroy();
  }
  static async findById(id) {
    const group = await PhotoGroup.findByPk(id, {
      include: [{ model: Photo, as: "photos", order: [["id", "DESC"]] }],
    });
    if (!group) throw new global.errs.NotFound("照片组不存在");
    return group;
  }
  static async listByAlbum(albumId) {
    return await PhotoGroup.findAll({
      where: { album_id: albumId },
      order: [["upload_time", "DESC"], ["id", "DESC"]],
      include: [{ model: Photo, as: "photos", order: [["id", "DESC"]] }],
    });
  }
}

class PhotoDao {
  static async batchCreate(records) {
    return await Photo.bulkCreate(records);
  }
  static async update(id, data) {
    const photo = await Photo.findByPk(id);
    if (!photo) throw new global.errs.NotFound("照片不存在");
    return await photo.update(data);
  }
  static async destroy(id) {
    const photo = await Photo.findByPk(id);
    if (!photo) throw new global.errs.NotFound("照片不存在");
    return await photo.destroy();
  }
}

class AlbumService {
  static async create(req) {
    const body = req.v.get("body");
    return await AlbumDao.create({
      title: body.title,
      description: body.description || null,
      cover: body.cover || null,
      user_id: req.auth.uid,
    });
  }
  static async update(req) {
    const id = req.v.get("path.id");
    const body = req.v.get("body");
    const data = {};
    if (body.title !== undefined) data.title = body.title;
    if (body.description !== undefined) data.description = body.description;
    if (body.cover !== undefined) data.cover = body.cover;
    return await AlbumDao.update(id, data);
  }
  static async destroy(req) {
    const id = req.v.get("body.id");
    await AlbumDao.destroy(id);
    return { id };
  }
  static async detail(req) {
    const id = req.v.get("path.id");
    const album = await AlbumDao.findById(id);
    const groups = await PhotoGroupDao.listByAlbum(id);
    return { ...album.toJSON(), groups };
  }
  static async list(req) {
    const query = req.v.get("query");
    return await AlbumDao.list(query);
  }
}

class PhotoGroupService {
  // 创建组 + 批量插入照片（一次请求）
  static async create(req) {
    const body = req.v.get("body");
    const { album_id, urls, title, upload_time } = body;
    const album = await Album.findByPk(album_id);
    if (!album) throw new global.errs.NotFound("相册不存在");

    const group = await PhotoGroupDao.create({
      album_id,
      title: title || null,
      upload_time: upload_time || new Date(),
      user_id: req.auth.uid,
    });

    const records = urls.map((url) => ({
      group_id: group.id,
      album_id,
      url,
      title: title || null,
      taken_at: null,
      user_id: req.auth.uid,
    }));
    await PhotoDao.batchCreate(records);

    return await PhotoGroupDao.findById(group.id);
  }

  static async update(req) {
    const id = req.v.get("path.id");
    const body = req.v.get("body");
    const data = {};
    if (body.title !== undefined) data.title = body.title;
    if (body.upload_time !== undefined) data.upload_time = body.upload_time;
    return await PhotoGroupDao.update(id, data);
  }

  static async destroy(req) {
    const id = req.v.get("path.id");
    await PhotoGroupDao.destroy(id);
    return { id };
  }
}

class PhotoService {
  static async update(req) {
    const id = req.v.get("path.id");
    const body = req.v.get("body");
    const data = {};
    if (body.title !== undefined) data.title = body.title;
    if (body.taken_at !== undefined) data.taken_at = body.taken_at;
    return await PhotoDao.update(id, data);
  }
  static async destroy(req) {
    const id = req.v.get("body.id");
    await PhotoDao.destroy(id);
    return { id };
  }
}

module.exports = {
  AlbumDao,
  PhotoGroupDao,
  PhotoDao,
  AlbumService,
  PhotoGroupService,
  PhotoService,
};