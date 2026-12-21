<script lang="ts" setup>
import { NResult, NEllipsis } from "naive-ui";
import "@/assets/css/pangju.css";
import { computed } from "vue";
import { isNotBlankString } from "@pangju666/utils/predicate";
import type { ErrorViewerProps } from "@/types/options.ts";

const props = withDefaults(
  defineProps<
    ErrorViewerProps & {
      /** 文件名，展示在错误描述区 */
      filename?: string;
      /** 文件地址，展示为可访问链接 */
      src?: string;
      /** 文件 MIME 类型，展示在描述区 */
      mimeType?: string;
    }
  >(),
  {
    reason: "文件预览失败",
    filename: undefined,
    src: undefined,
    mimeType: undefined,
    status: "error",
  },
);

const safeHref = computed(() => {
  const value = props.src ?? "";
  return /^(?:https?|blob):/i.test(value) ? value : undefined;
});
</script>

<template>
  <div class="pangju-flex-center">
    <n-result :status="status" size="huge" :title="reason" class="error-viewer">
      <div class="descriptions">
        <div v-if="isNotBlankString(filename)" class="description-item">
          <div class="title">文件名称：</div>
          <n-ellipsis>
            {{ filename }}
          </n-ellipsis>
        </div>
        <div v-if="isNotBlankString(mimeType)" class="description-item">
          <div class="title">MIME类型：</div>
          <n-ellipsis>{{ mimeType }}</n-ellipsis>
        </div>
        <div v-if="src" class="description-item">
          <div class="title">文件链接：</div>
          <n-ellipsis>
            <a
              v-if="safeHref"
              :href="safeHref"
              target="_blank"
              rel="noopener noreferrer"
            >
              {{ src }}
            </a>
            <span v-else>{{ src }}</span>
          </n-ellipsis>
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
