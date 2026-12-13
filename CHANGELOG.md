# CHANGELOG

## [2.0.0] 2026.12.10

- refactor: 将各个文件格式的预览依赖包改成`动态import`，相关依赖改为可选的`peerDependencies`
- perf: 每个组件改为显式导入`navie-ui`组件，不再依赖自动导入插件
- feat: 新增各个文件类型预览组件在src为`null`、`undefined`或空白字符串时发送`error`事件
- fix(AudioViewer): 修正暂停操作时封面动画旋转角度清零问题
- refactor(AudioViewer): 新增`coverSize`属性，删除废弃的`coverHeight`属性
- refactor(AudioViewer): 删除`controls`属性
- perf(AudioViewer): 没有传入标题时，标题元素不再渲染
- perf(AudioViewer): 将`coverFallbackIcon`属性的默认值更换为`ionicons5`的`MusicalNote`图标
- perf(AudioViewer): 当`@videojs/html`包存在时，使用`audio-player`来加载音频，未导入该包时使用`audio`标签
- feat(AudioViewer): 新增`preload`属性，用来向`audio`标签传入`preload`属性
- feat(AudioViewer): 新增`crossorigin`属性，用来向`audio`标签传入`crossorigin`属性
- feat(AudioViewer): 新增`loop`属性，用来向`audio`标签传入`loop`属性
- feat(AudioViewer): 新增`muted`属性，用来向`audio`标签传入`muted`属性
- feat(AudioViewer): 新增`language`属性，用来指定`@videojs/html`的国际化属性
- feat(AudioViewer): 新增支持`m3u8`格式的音频
- feat(AudioViewer): 新增`coverPlaceholderIcon`属性，表示封面加载时的占位图标
- feat(AudioViewer): 新增`mimeType`属性，用来判断是否为`m3u8`属性
- refactor(VideoViewer): `src`属性类型改为`string`，不再支持`UrlWithMimeType`类型
- refactor(VideoViewer): 使用`@videojs/html`重写视频预览组件
- refactor(VideoViewer): 删除`playerOptions`属性
- perf(VideoViewer): 当`@videojs/html`包存在时，使用`video-player`来加载视频，未导入该包时使用`video`标签
- feat(VideoViewer): 新增`loop`属性，用来向`video`标签传入`loop`属性
- feat(VideoViewer): 新增`muted`属性，用来向`video`标签传入`muted`属性
- feat(VideoViewer): 新增`language`属性，用来指定`@videojs/html`的国际化属性
- feat(VideoViewer): 新增`preload`属性，用来向`video`标签传入`preload`属性
- feat(VideoViewer): 新增`crossorigin`属性，用来向`video`标签传入`crossorigin`属性
- feat(VideoViewer): 新增`autoplay`属性，用来向`video`标签传入`autoplay`属性
- feat(VideoViewer): 新增`subtitles`属性，用来定义视频字幕
- feat(VideoViewer): 新增`mimeType`属性，用来判断是否为`m3u8`属性
- feat(VideoViewer): 新增`title`属性，用来定义视频标题


- perf(ImageViewer): 优化内部实现


- perf(DxfViewer): 优化内部实现

- perf(OfficeViewer): 优化内部实现，去除默认文件名
- perf(PdfViewer): 优化内部实现，去除默认文件名
- perf(PdfViewer): `id`属性默认值修改为`only-office-pdf-editor`
- perf(ModelViewer): 优化内部实现
- feat(ErrorViewer): 新增`status`属性，用来向`navie-ui`的`NResult`组件传入`status`属性，之前该属性固定为`500`，现在默认为`error`
- fix(ErrorViewer): 修复之前`src`属性如果传入脚本代码会被执行的漏洞
- fix(UnknownViewer): 修复之前`src`属性如果传入脚本代码会被执行的漏洞
- feat(UnknownViewer): 新增`status`属性，用来向`navie-ui`的`NResult`组件传入`status`属性，之前该属性固定为`403`，现在默认为`warning`
- fix(JsonViewer): 修复使用`fetch`执行下载文件操作时没有判断响应状态码的问题
- fix(TextViewer): 修复使用`fetch`执行下载文件操作时没有判断响应状态码的问题
- fix(MarkdownViewer): 修复使用`fetch`执行下载文件操作时没有判断响应状态码的问题
- fix(FileList): 优化内部实现
- fix(FilePreview): 优化内部实现
- fix(FileViewer): 优化内部实现