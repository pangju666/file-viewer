# CHANGELOG

## [2.0.0] 2026.12.10

- refactor: 将各个文件格式的预览依赖包改成`动态import`，相关依赖改为可选的`peerDependencies`
- perf: 每个组件改为显式导入`navie-ui`组件，不再依赖自动导入插件
- perf: 打包产物排除所有`dependencies`和`peerDependencies`的包
- docs: 完善`dts`文件中的注释
- feat: 新增各个文件类型预览组件在src为`null`、`undefined`或空白字符串时发送`error`事件
- fix(AudioViewer): 修正暂停操作时封面动画旋转角度清零问题
- refactor(AudioViewer): 新增`coverSize`属性，删除废弃的`coverHeight`属性
- refactor(AudioViewer): 删除`controls`属性
- refactor(VideoViewer): `src`属性类型改为`UrlWithMimeType | string`，支持传入`MIME 类型`
- perf(AudioViewer): 没有传入标题时，标题元素不再渲染
- perf(AudioViewer): 将`coverFallbackIcon`属性的默认值更换为`ionicons5`的`MusicalNote`图标
- perf(AudioViewer): 当`@videojs/html`包加载成功时，使用`audio-player`来加载音频，否则使用`audio`标签
- feat(AudioViewer): 新增`preload`属性，用来向`audio`标签传入`preload`属性
- feat(AudioViewer): 新增`crossorigin`属性，用来向`audio`标签传入`crossorigin`属性
- feat(AudioViewer): 新增`loop`属性，用来向`audio`标签传入`loop`属性
- feat(AudioViewer): 新增`muted`属性，用来向`audio`标签传入`muted`属性
- feat(AudioViewer): 新增`language`属性，用来指定`@videojs/html`的国际化属性
- feat(AudioViewer): 新增支持`m3u8`格式的音频
- feat(AudioViewer): 新增`coverPlaceholderIcon`属性，表示封面加载时的占位图标
- refactor(VideoViewer): 使用`@videojs/html`重写视频预览组件
- refactor(VideoViewer): 删除`playerOptions`属性
- perf(VideoViewer): 当`@videojs/html`包加载成功时，使用`video-player`来加载视频，否则使用`video`标签
- feat(VideoViewer): 新增`loop`属性，用来向`video`标签传入`loop`属性
- feat(VideoViewer): 新增`muted`属性，用来向`video`标签传入`muted`属性
- feat(VideoViewer): 新增`language`属性，用来指定`@videojs/html`的国际化属性
- feat(VideoViewer): 新增`preload`属性，用来向`video`标签传入`preload`属性
- feat(VideoViewer): 新增`crossorigin`属性，用来向`video`标签传入`crossorigin`属性
- feat(VideoViewer): 新增`autoplay`属性，用来向`video`标签传入`autoplay`属性
- feat(VideoViewer): 新增`subtitles`属性，用来定义视频字幕
- feat(VideoViewer): 新增`title`属性，用来定义视频标题
- perf(ImageViewer): 当`viewerjs`包加载成功时，使用`viewerjs`来预览图像，否则使用`navie-ui`的`NImagePreview`组件
- fix(DxfViewer): 修复图层列表高度和滚动条高度不一致问题
- refactor(DxfViewer): `src`属性类型改为`UrlWithFileEncoding | string`，支持传入`fileEncoding`
- refactor(DxfViewer): `dxfViewerOptions`属性更名为`viewerOptions`
- perf(DxfViewer): 当`dxf-viewer`包加载失败时，不渲染任何内容
- perf(DxfViewer): 当`three`包加载失败时，不设置画布背景颜色，使用`dxf-viewer`的默认配置
- perf(DxfViewer): 去除`dxfViewerOptions`中的`fileEncoding`属性
- perf(DxfViewer): 去除进度条的圆角
- feat(DxfViewer): 新增`progressBarHeight`属性，表示加载进度条高度
- feat(DxfViewer): 新增`showAllLayers`属性，表示强制显示全部图层
- feat(DxfViewer): 新增`workerFactory`属性，用来向`dxf-viewer`的`Load`函数传递参数
- refactor(ModelViewer): `src`属性类型改为`ModelUrl | string`，支持传入`MIME 类型`和`后缀`
- refactor(ModelViewer): `babylonViewerAttributes`属性更名为`viewerAttributes`，并参照官方文档补全类型定义
- feat(ModelViewer): 新增`showToolBar`属性，表示是否显示工具栏
- perf(ModelViewer): 当`@babylonjs/viewer`包加载失败时，不渲染任何内容
- perf(ModelViewer): 当`@babylonjs/core`和`@babylonjs/loaders`包加载失败时，尝试加载`@babylonjs/lite`包（仅支持`glb`、`gltf`类型和`WebGPU`引擎）
- perf(ModelViewer): 如果模型类型不为`glb`或`gltf`且`@babylonjs/core`和`@babylonjs/loaders`包加载失败时，不渲染任何内容
- perf(ModelViewer): 当`@babylonjs/core`和`@babylonjs/loaders`包加载失败时，`viewerAttributes.engine`属性强制为`WebGPU`
- fix(MarkdownViewer): 修复目录遮盖文档内容问题
- fix(MarkdownViewer): 修复使用`fetch`执行下载文件操作时没有判断响应状态码的问题
- perf(MarkdownViewer): 使用`fetch`执行下载文件操作时禁用重定向
- refactor(MarkdownViewer): `mdPreviewProps`属性更名为`viewerProps`
- refactor(MarkdownViewer): `src`属性类型改为`UrlWithFileEncoding | string | Blob`，支持传入`Blob`
- refactor(MarkdownViewer): `catalogWidth`属性类型改为`string | number`，支持传入`CSS`字面量`
- fix(JsonViewer): 修复使用`fetch`执行下载文件操作时没有判断响应状态码的问题
- refactor(JsonViewer): `jsonViewerProps`属性更名为`viewerProps`
- refactor(JsonViewer): `src`属性类型改为`UrlWithFileEncoding | string | Blob`，支持传入`Blob`
- perf(MarkdownViewer): 使用`fetch`执行下载文件操作时禁用重定向
- fix(TextViewer): 修复使用`fetch`执行下载文件操作时没有判断响应状态码的问题
- refactor(TextViewer): `src`属性类型改为`UrlWithFileEncoding | string | Blob`，支持传入`Blob`
- perf(MarkdownViewer): 使用`fetch`执行下载文件操作时禁用重定向
- perf(OfficeViewer): 去除默认文件名
- perf(PdfViewer): 去除默认文件名
- perf(PdfViewer): `id`属性默认值修改为`only-office-pdf-editor`
- feat(ErrorViewer): 新增`status`属性，用来向`navie-ui`的`NResult`组件传入`status`属性，默认为`error`
- fix(ErrorViewer): 修复`src`属性如果传入脚本代码会被执行的漏洞
- fix(UnknownViewer): 修复`src`属性如果传入脚本代码会被执行的漏洞
- feat(UnknownViewer): 新增`status`属性，用来向`navie-ui`的`NResult`组件传入`status`属性，默认为`warning`
- fix(FilePreview): 修复在文件类型解析结束前渲染`unknown-viewer`组件的问题
- refactor(FilePreview): `viewerProps`属性更名改为`viewerOptions`
- refactor(FilePreview): 所有文件类型预览组件插槽改为统一传递`extension`、`file-url`、`mime-type`、`file-encoding`参数
- perf(FilePreview): 强化对`Blob`类型的支持
- perf(FilePreview): 优化自定义类型匹配逻辑
- perf(FilePreview): 针对纯文本文件（json、md、dxf和部分3D模型文件类型），新增后缀名称获取，配合`MIME 类型`正确判断文件类型
- perf(FilePreview): `loading-error`事件增加`error`和`reason`参数，用于传递`Error`和原因
- feat(FilePreview): 新增`enableError`属性，用来控制是否显示渲染错误信息
- feat(FilePreview): 新增`preloadModules`属性，用来控制是否在初始化时预热各文件类型依赖的外部依赖
- feat(FilePreview): 新增`detectFileType`属性，配置自定义文件类型检测逻辑
- feat(FilePreview): 新增`autoDetectType`属性，在文件未提供`MIME 类型`时配置是否自动检测文件类型
- feat(FilePreview): 新增`module-loading-start`事件，在文件类型依赖的外部依赖开始加载时发出
- feat(FilePreview): 新增`module-loading-end`事件，在文件类型依赖的外部依赖结束加载时发出







- fix(FileList): 优化内部实现

- fix(FileViewer): 优化内部实现