# 声屿 Soundisle

![声屿听景首页：秋江红枫与山水倒影中展示许嵩《有何不可》，底部为音乐播放器。](docs/images/listening-room.jpg)

一个单用户的音乐网站。界面使用 Next.js App Router、TypeScript 和 Tailwind CSS，听景页以全屏秋江山水为背景，原生 CSS 驱动水面倒影循环，流水可单独暂停。曲库以叠在画上的面板打开。界面使用宋体标题，并适配系统的减少动态效果设置。

## 本地运行

使用 Node.js 22 或 24 和可连接的 PostgreSQL 数据库。在 PostgreSQL 中创建专用数据库，将 `.env.example` 复制为 `.env`，修改其中的 `DATABASE_URL`，然后执行：

```sh
npm ci
npm run db:setup
npm run dev -- --hostname 127.0.0.1 --port 3016
```

打开 <http://127.0.0.1:3016>。生产模式可先运行 `npm run build`，再运行 `npm start -- --hostname 127.0.0.1 --port 3016`。

## 曲库与播放

- 内置音源来自 [RiverStormWinds/Music](https://github.com/RiverStormWinds/Music/tree/a041488538e99b253a25558d9e231c1454cd78e1)。当前收录该版本 22 个目录下的 92 个音频文件，包含单曲、合集及现场版本。音频位于 `public/music/`，播放器直接从本站读取，列出的时长来自文件本身。曲目菜单可打开对应的仓库文件。
- 曲目简介、艺人署名和发行封面从本地资料读取。91 个内置音频使用文件内嵌的发行封面，《新鸳鸯蝴蝶梦》现场版采用[青年晚报北京站海报](https://ent.sina.cn/music/yneidi/2017-07-12/detail-ifyhwehx5790471.d.html)。曲库按歌曲合并为 70 首，每首配有一张本站制作的水彩插画。各张专辑中仍可播放相应的收录版本。相同文件重复上传时会复用已有记录。
- 从页面右上角「上传音乐」选择或拖入多个文件。单个文件最大 32 MB，支持 MP3、M4A、WAV、FLAC、OGG、AAC，实际播放格式由浏览器支持情况决定。
- 后端读取音频标签与时长，通过 Prisma 将音频和元数据保存在 PostgreSQL 中。流媒体接口支持 HTTP Range，用于播放和跳转。
- 喜欢的歌曲与最近播放记录保存在当前浏览器。上传曲库属于该服务实例。本地服务按个人使用设计。
