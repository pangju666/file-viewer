<script lang="ts" setup>
import { computed, onMounted, watch, ref } from "vue";
import {
  NInput,
  NIcon,
  NSelect,
  NTag,
  NInfiniteScroll,
  NCard,
  NBackTop,
  NEmpty,
  NSkeleton,
  NEllipsis,
  NButton,
  NSpace,
  NImage,
} from "naive-ui";
import {
  downloadFile,
  formatByteSize,
  isNotEmptyString,
} from "@pangju666/utils";
import type { FileItem, FileTag, FileType } from "@/types/file.ts";
import { Image, Search } from "@vicons/ionicons5";
import type { FileListProps } from "@/types/options.ts";
import "@/assets/css/pangju.css";
import {
  isBlob,
  isFile,
  isNil,
  isFunction,
  isNumber,
  isString,
  isNotNil,
  isPromise,
} from "es-toolkit/predicate";
import { isNotBlankString } from "@pangju666/utils/predicate";

const props = withDefaults(defineProps<FileListProps>(), {
  title: "文件列表",
  showDescriptions: true,
  showCover: true,
  showTags: true,
  showType: true,
  showBackTop: true,
  showSearch: true,
  showTitle: true,
  showFilter: true,
  coverHeight: 150,
  coverObjectFit: "fill",
  coverFallbackSrc: undefined,
  coverFallbackIcon: Image,
  coverPlaceholderSrc: undefined,
  coverPlaceholderIcon: Image,
  coverLazy: false,
  types: undefined,
  cardSize: "small",
  cardHoverable: true,
  cardBordered: true,
  data: undefined,
  onLoad: undefined,
  filter: undefined,
  noMore: undefined,
  customDownload: undefined,
});

const emits = defineEmits<{
  (e: "click-file", file: FileItem): void;
}>();

const sourceFileItems = ref<FileItem[]>([]);
const currentPage = ref<number>(1);
const loading = ref<boolean>(false);
const fileItemList = ref<FileItem[]>([]);
const internalNoMore = ref<boolean>(false);

const inputValue = ref<string>();

const appliedKeyword = ref<string>();

const selectFileTypes = ref<string[]>([]);
const fileTypesOptions = ref<{ label: string; value: string }[]>([]);

const isEmpty = computed(
  () => fileItemList.value.length === 0 && !loading.value,
);

const isNoMore = computed(() => {
  if (!isFunction(props.onLoad)) {
    return true;
  }
  if (isNotNil(props.noMore)) {
    return props.noMore;
  }
  return internalNoMore.value;
});

watch(
  () => props.data,
  async (newVal) => {
    if (isFunction(props.onLoad) || isNil(newVal)) {
      return;
    }

    await applyData(newVal);
  },
);

watch(
  () => props.types,
  async (newVal) => {
    if (isNil(newVal)) {
      return;
    }

    await applyTypes(newVal);
  },
);

watch(
  () => selectFileTypes.value,
  (val) => {
    if (isFunction(props.onLoad)) {
      loadFileList(appliedKeyword.value, val, true);
    } else {
      filterFileItems(appliedKeyword.value, val);
    }
  },
);

async function loadFileList(keyword?: string, types?: string[], reset = false) {
  if (!isFunction(props.onLoad)) {
    return;
  }
  if (!reset && loading.value) {
    return;
  }
  if (!reset && isNoMore.value) {
    return;
  }

  if (reset) {
    fileItemList.value = [];
    currentPage.value = 1;
    internalNoMore.value = false;
  }

  loading.value = true;
  try {
    const result = await getResult(
      props.onLoad(currentPage.value, types ?? [], keyword),
    );

    if (result.length === 0) {
      internalNoMore.value = true;
    } else {
      fileItemList.value.push(...result);
      ++currentPage.value;
    }
  } catch (e) {
    if (reset) {
      fileItemList.value = [];
    }
    console.error("加载文件列表失败:", e);
  } finally {
    loading.value = false;
  }
}

function refreshData() {
  appliedKeyword.value = inputValue.value;

  if (isFunction(props.onLoad)) {
    loadFileList(appliedKeyword.value, selectFileTypes.value, true);
  } else {
    filterFileItems(appliedKeyword.value, selectFileTypes.value);
  }
}

function filterFileItems(keyword?: string, types: string[] = []) {
  fileItemList.value = sourceFileItems.value.filter((item) => {
    if (isFunction(props.filter)) {
      return props.filter(item, types, keyword);
    }

    let flag = true;

    if (isNotBlankString(item?.name) && isNotEmptyString(keyword)) {
      flag = item.name.includes(keyword);
    }

    if (isNotNil(item?.type) && types.length > 0) {
      flag = types.includes(isString(item.type) ? item.type : item.type.value);
    }

    return flag;
  });
}

function handleScrollLoad() {
  if (isNoMore.value || !isFunction(props.onLoad) || loading.value) {
    return;
  }
  loadFileList(appliedKeyword.value, selectFileTypes.value, false);
}

function handleClickDownload(fileItem: FileItem) {
  if (props.customDownload) {
    props.customDownload(fileItem);
  } else {
    if (isNotBlankString(fileItem?.source)) {
      downloadFile(fileItem?.source, fileItem?.name);
    } else if (isBlob(fileItem?.source)) {
      const downloadUrl = URL.createObjectURL(fileItem?.source);
      downloadFile(downloadUrl, fileItem?.name);
      setTimeout(() => URL.revokeObjectURL(downloadUrl), 0);
    }
  }
}

async function getResult<T>(
  value: T | Promise<T> | (() => T) | (() => Promise<T>),
): Promise<T> {
  const result = isFunction(value) ? (value as () => T | Promise<T>)() : value;

  if (isPromise(result)) {
    return await result;
  }

  return result as T;
}

function getFilename(fileItem: FileItem) {
  if (isNotBlankString(fileItem?.name)) {
    return fileItem?.name;
  } else if (
    isFile(fileItem?.source) &&
    isNotBlankString(fileItem?.source.name)
  ) {
    return fileItem?.source.name;
  }
  return undefined;
}

function getFileSize(fileItem: FileItem) {
  if (isNumber(fileItem?.size)) {
    return fileItem.size;
  } else if (isBlob(fileItem?.source) && isNumber(fileItem.source.size)) {
    return fileItem.source.size;
  }
  return 0;
}

function getFileType(type?: FileType) {
  if (isNotBlankString(type)) {
    return type;
  } else if (isNotBlankString(type?.label)) {
    return type?.label;
  }
  return undefined;
}

function setFileTypesOptionsFromTypes(fileTypes: FileType[]) {
  const options = new Map<string, string>();

  fileTypes.forEach((item) => {
    const value = isString(item) ? item : item.value;

    if (!isNotBlankString(value)) {
      return;
    }

    options.set(value, getFileType(item) ?? value);
  });

  fileTypesOptions.value = Array.from(options, ([value, label]) => ({
    label,
    value,
  }));
}

function setFileTypesOptionsFromItems(fileItems: FileItem[]) {
  const options = new Map<string, string>();

  fileItems.forEach((item) => {
    const type = item?.type;

    if (isNil(type)) {
      return;
    }

    const value = isString(type) ? type : type.value;

    if (!isNotBlankString(value)) {
      return;
    }

    options.set(value, getFileType(type) ?? value);
  });

  fileTypesOptions.value = Array.from(options, ([value, label]) => ({
    label,
    value,
  }));
}

async function applyData(data: NonNullable<FileListProps["data"]>) {
  try {
    sourceFileItems.value = (await getResult<FileItem[]>(data)) ?? [];
  } catch (e) {
    console.error("读取文件列表数据失败:", e);
    sourceFileItems.value = [];
  }

  fileItemList.value = sourceFileItems.value;

  if (isNil(props.types)) {
    setFileTypesOptionsFromItems(sourceFileItems.value);
  }
}

async function applyTypes(types: NonNullable<FileListProps["types"]>) {
  try {
    setFileTypesOptionsFromTypes((await getResult<FileType[]>(types)) ?? []);
  } catch (e) {
    console.error("读取文件类型失败:", e);
    fileTypesOptions.value = [];
  }
}

function getFileTagType(tag?: FileTag) {
  if (isNil(tag) || isString(tag)) {
    return "info";
  }
  return isNotBlankString(tag?.type) ? tag?.type : "info";
}

function getFileTagValue(tag?: FileTag) {
  if (isNotBlankString(tag)) {
    return tag;
  } else if (isNotBlankString(tag?.value)) {
    return tag?.value;
  }
  return undefined;
}

onMounted(async () => {
  const types = props.types;
  const data = props.data;

  if (isNotNil(types)) {
    await applyTypes(types);
  }

  if (!isFunction(props.onLoad) && isNotNil(data)) {
    await applyData(data);
  } else {
    internalNoMore.value = false;
    await loadFileList(appliedKeyword.value, selectFileTypes.value, true);
  }
});

defineExpose({
  refreshData,
});
</script>

<template>
  <div class="container">
    <slot v-if="showTitle" name="title">
      <div class="title">{{ title }}</div>
    </slot>
    <slot v-if="showSearch" name="search">
      <div class="search-input">
        <n-input
          v-model:value="inputValue"
          round
          placeholder="请输入文件名"
          @keydown.enter="refreshData"
        >
          <template #suffix>
            <n-icon
              :size="24"
              class="pangju-cursor-pointer"
              @click="refreshData"
            >
              <Search />
            </n-icon>
          </template>
        </n-input>
      </div>
    </slot>
    <slot v-if="showFilter" name="filter">
      <div class="label-select">
        <n-select
          v-model:value="selectFileTypes"
          multiple
          placeholder="请选择文件类型"
          :options="fileTypesOptions"
        />
      </div>
    </slot>
    <div class="file-card-list">
      <n-infinite-scroll
        class="pangju-h-100"
        :distance="10"
        @load="handleScrollLoad"
      >
        <slot name="list" :file-list="fileItemList">
          <n-card
            v-for="(fileItem, i) in fileItemList"
            :key="i"
            class="file-card pangju-cursor-pointer"
            :hoverable="cardHoverable"
            :bordered="cardBordered"
            embedded
            :size="cardSize"
            :segmented="{
              content: true,
              footer: true,
              action: true,
            }"
          >
            <template #header>
              <slot name="card-header" :file-item="fileItem">
                <div v-if="getFilename(fileItem)" class="pangju-mr-10">
                  <n-ellipsis>
                    {{ getFilename(fileItem) }}
                  </n-ellipsis>
                </div>
              </slot>
            </template>
            <template #header-extra>
              <slot name="card-header-extra" :file-item="fileItem">
                <n-tag
                  v-if="showType && getFileType(fileItem?.type)"
                  :bordered="false"
                  type="info"
                  size="small"
                >
                  {{ getFileType(fileItem?.type) }}
                </n-tag>
              </slot>
            </template>
            <template #cover>
              <slot name="card-cover" :file-item="fileItem">
                <div v-if="showCover" class="pangju-p-10 pangju-h-center">
                  <n-image
                    v-if="fileItem?.cover"
                    :lazy="coverLazy"
                    preview-disabled
                    :object-fit="coverObjectFit"
                    :height="coverHeight"
                    :src="fileItem?.cover"
                    @click="emits('click-file', fileItem)"
                  >
                    <template v-if="coverLazy" #placeholder>
                      <img
                        v-if="coverPlaceholderSrc"
                        :src="coverPlaceholderSrc"
                        :height="coverHeight"
                        :style="{ objectFit: coverObjectFit }"
                      />
                      <n-icon
                        v-else
                        :size="coverHeight"
                        :component="coverPlaceholderIcon"
                      />
                    </template>
                    <template #error>
                      <img
                        v-if="coverFallbackSrc"
                        :src="coverFallbackSrc"
                        :height="coverHeight"
                        :style="{ objectFit: coverObjectFit }"
                      />
                      <n-icon
                        v-else
                        :size="coverHeight"
                        :component="coverFallbackIcon"
                      />
                    </template>
                  </n-image>
                  <n-icon
                    v-else
                    :size="coverHeight"
                    :component="coverPlaceholderIcon"
                  />
                </div>
              </slot>
            </template>
            <template #footer>
              <slot name="card-footer" :file-item="fileItem">
                <n-space v-if="showTags && fileItem?.tags" class="file-tags">
                  <n-tag
                    v-for="(tag, j) in fileItem?.tags"
                    :key="'file-item-tag-' + i + '-' + j"
                    :type="getFileTagType(tag)"
                    size="small"
                  >
                    <span v-if="getFileTagValue(tag)">{{
                      getFileTagValue(tag)
                    }}</span>
                  </n-tag>
                </n-space>
              </slot>
            </template>
            <template #action>
              <slot name="card-action" :file-item="fileItem">
                <div class="pangju-flex-space-between">
                  <div>
                    <n-button
                      size="tiny"
                      class="pangju-mr-10"
                      type="info"
                      @click.stop="emits('click-file', fileItem)"
                      >查看</n-button
                    >
                    <n-button
                      size="tiny"
                      type="success"
                      @click.stop="handleClickDownload(fileItem)"
                      >下载</n-button
                    >
                    <slot name="card-action-extra" :file-item="fileItem"></slot>
                  </div>
                  <slot name="card-action-right" :file-item="fileItem">
                    <div v-if="getFileSize(fileItem) > 0">
                      {{ formatByteSize(getFileSize(fileItem)) }}
                    </div>
                  </slot>
                </div>
              </slot>
            </template>
            <template #default>
              <slot name="card-default" :file-item="fileItem">
                <div
                  v-if="showDescriptions && fileItem?.descriptions"
                  class="file-descriptions"
                >
                  <div
                    v-for="(description, j) in fileItem?.descriptions"
                    :key="'file-item-description-' + i + '-' + j"
                    class="file-description-item"
                  >
                    <div
                      v-if="description?.name"
                      class="file-description-item-name"
                    >
                      {{ description.name }}
                    </div>
                    <n-ellipsis v-if="description?.value">
                      {{ description.value }}
                    </n-ellipsis>
                  </div>
                </div>
              </slot>
            </template>
          </n-card>
        </slot>
        <slot v-if="loading" name="loading">
          <n-card
            :hoverable="cardHoverable"
            :bordered="cardBordered"
            embedded
            :size="cardSize"
            :segmented="{
              content: true,
              footer: true,
              action: true,
            }"
          >
            <template #header>
              <n-skeleton width="90%"> </n-skeleton>
            </template>
            <template #header-extra>
              <n-skeleton width="50px"> </n-skeleton>
            </template>
            <template #cover>
              <n-skeleton :height="coverHeight"> </n-skeleton>
            </template>
            <template #footer>
              <n-skeleton> </n-skeleton>
            </template>
            <template #action>
              <div style="display: flex">
                <n-skeleton width="30px" class="pangju-mr-10"> </n-skeleton>
                <n-skeleton width="30px"> </n-skeleton>
              </div>
            </template>
            <template #default>
              <n-skeleton class="pangju-mb-5"> </n-skeleton>
              <n-skeleton class="pangju-mb-5"> </n-skeleton>
              <n-skeleton> </n-skeleton>
            </template>
          </n-card>
        </slot>
        <slot v-if="isEmpty" name="empty">
          <n-empty
            class="pangju-h-100 pangju-flex-center"
            description="文件列表为空"
          >
          </n-empty>
        </slot>
        <slot v-if="isNoMore && !isEmpty" name="no-more">
          <div class="pangju-h-center">没有更多了</div>
        </slot>
        <slot v-if="showBackTop" name="back-top">
          <n-back-top :right="20" style="z-index: 9999" />
        </slot>
      </n-infinite-scroll>
    </div>
  </div>
</template>

<style scoped lang="less">
.container {
  display: flex;
  padding: 5px 10px;
  height: 100%;
  flex-direction: column;
  box-sizing: border-box;
  gap: 16px;

  .title {
    font-size: 24px;
    line-height: 30px;
    font-weight: bold;
    color: #333;
    flex-shrink: 0;
  }

  .search-input {
    flex-shrink: 0;
  }

  .label-select {
    flex-shrink: 0;
  }

  .file-card-list {
    flex: 1;
    min-height: 550px;

    .file-card {
      margin-bottom: 10px;

      .file-descriptions {
        display: flex;
        flex-direction: column;
        gap: 5px;

        .file-description-item {
          display: flex;
          justify-content: space-between;
          align-items: center;

          .file-description-item-name {
            font-weight: bold;
            text-wrap: nowrap;
            margin-right: 15px;
          }
        }
      }

      .file-tags {
        margin-top: 10px;
      }
    }
  }
}
</style>
