<script setup lang="ts">
import ErrorViewer from "@/components/viewer/ErrorViewer.vue";

const filename = "季度经营分析-对外版.pptx";
const mimeType =
  "application/vnd.openxmlformats-officedocument.presentationml.presentation";
const url = "https://disk.sample.cat/files/quarterly-report.pptx";

const longFilename =
  "2026年第三季度经营分析报告（修订稿）-附件二-财务明细-对外发布版本.pptx";
const longUrl =
  "https://disk.sample.cat/files/2026/q3/quarterly-report-final-revision-2.pptx?token=6f1c9a0d7e2b4a8f9c3d5e7a1b2c4d6e";

/* 非 http(s) 协议：整行不渲染外链（不降级为纯文本链接） */
const unsafeUrl = "javascript:alert('xss')";
</script>

<template>
  <Story title="ErrorViewer 预览失败">
    <Variant title="仅标题（默认）">
      <error-viewer />
    </Variant>

    <Variant title="完整信息">
      <error-viewer
        reason="该文件格式暂不支持预览"
        :filename="filename"
        :url="url"
        :mime-type="mimeType"
        extension="pptx"
        file-encoding="utf-8"
      />
    </Variant>

    <Variant title="长文件名与长链接（截断 + tooltip）">
      <error-viewer
        :filename="longFilename"
        :url="longUrl"
        :mime-type="mimeType"
      />
    </Variant>

    <Variant title="状态 404（文件不存在）">
      <error-viewer
        reason="文件不存在"
        status="404"
        :filename="filename"
        :url="longUrl"
      />
    </Variant>

    <Variant title="状态 500（服务异常）">
      <error-viewer
        reason="文件服务暂时不可用"
        status="500"
        :filename="filename"
        :url="url"
      />
    </Variant>

    <Variant title="非法协议（不展示外链）">
      <error-viewer :filename="filename" :url="unsafeUrl" />
    </Variant>
  </Story>
</template>

<docs lang="md">
# ErrorViewer 预览失败

基于 Naive UI [`NResult`](https://www.naiveui.com/zh-CN/components/result) 的预览失败占位组件，用于展示错误原因与文件描述信息；属于纯展示组件，不发起请求、不监听来源变更。

## 基本用法

```vue
<error-viewer
  reason="该文件格式暂不支持预览"
  filename="report.pptx"
  url="https://example.com/report.pptx"
/>
```

## Props

| 属性         | 类型                                                                                                    | 默认值          | 说明                                                                                     |
| ------------ | ------------------------------------------------------------------------------------------------------- | --------------- | ---------------------------------------------------------------------------------------- |
| `reason`     | `string`                                                                                                | `"文件预览失败"` | 错误原因说明文案，作为结果标题展示；传空字符串时不渲染标题区                              |
| `status`     | `"info" \| "success" \| "warning" \| "error" \| "404" \| "403" \| "500" \| "418"`                     | `"error"`       | 结果状态图标，取值见 [Naive UI Result Props](https://www.naiveui.com/zh-CN/components/result#Result-Props) |
| `filename`   | `string`                                                                                                | —               | 文件名，展示在描述区                                                                     |
| `url`        | `string`                                                                                                | —               | 文件地址；仅 `http(s)` 地址渲染为外链，其余协议（含 `blob:`、`javascript:`、`data:`）整行不展示链接 |
| `mimeType`   | `string`                                                                                                | —               | 文件 MIME 类型，展示在描述区                                                             |
| `extension`  | `string`                                                                                                | —               | 文件扩展名（格式），展示在描述区                                                         |
| `fileEncoding` | `string`                                                                                              | —               | 文本类文件编码，展示在描述区                                                             |
</docs>
