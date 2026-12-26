<script lang="ts" setup>
import { NResult, NEllipsis } from "naive-ui";
import "@/assets/css/pangju.css";
import { computed } from "vue";
import { isNotBlankString } from "@pangju666/utils/predicate";
import type { ErrorViewerProps } from "@/types/options.ts";

const props = withDefaults(defineProps<ErrorViewerProps>(), {
  reason: "文件预览失败",
  status: "error",
  filename: undefined,
  url: undefined,
  mimeType: undefined,
  extension: undefined,
  fileEncoding: undefined,
});

const safeHref = computed(() => {
  const value = props.url ?? "";
  return /^https?:/i.test(value) ? value : undefined;
});
</script>

<template>
  <div class="pangju-flex-center">
    <n-result :status="status" size="huge" :title="reason" class="error-viewer">
      <div class="descriptions">
        <div v-if="isNotBlankString(filename)" class="description-item">
          <div class="title">文件名：</div>
          <n-ellipsis>
            {{ filename }}
          </n-ellipsis>
        </div>
        <div v-if="safeHref" class="description-item">
          <div class="title">原始链接：</div>
          <n-ellipsis>
            <a :href="safeHref" target="_blank" rel="noopener noreferrer">
              {{ safeHref }}
            </a>
          </n-ellipsis>
        </div>
        <div v-if="isNotBlankString(mimeType)" class="description-item">
          <div class="title">MIME类型：</div>
          <n-ellipsis>{{ mimeType }}</n-ellipsis>
        </div>
        <div v-if="isNotBlankString(extension)" class="description-item">
          <div class="title">格式：</div>
          <n-ellipsis>{{ extension }}</n-ellipsis>
        </div>
        <div v-if="isNotBlankString(fileEncoding)" class="description-item">
          <div class="title">文件编码：</div>
          <n-ellipsis>{{ fileEncoding }}</n-ellipsis>
        </div>
      </div>
    </n-result>
  </div>
</template>

<style lang="less" scoped>
.error-viewer {
  padding: 0 15px;
  max-width: 100%;

  .descriptions {
    margin: 0 auto;
    max-width: 80%;
    font-size: 16px;

    .description-item {
      display: flex;
      margin-bottom: 15px;

      .n-ellipsis {
        flex: 1;
        min-width: 0;
      }

      .title {
        flex: 0 0 92px;
        margin-right: 8px;
        font-weight: bold;
        word-break: keep-all;
      }
    }
  }
}
</style>
