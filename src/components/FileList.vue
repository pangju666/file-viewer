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
import { downloadFile, formatByteSize } from "@pangju666/utils";
import type { Data, FileItem, FileTag, FileType } from "@/types/common.ts";
import { Image, Search } from "@vicons/ionicons5";
import type { FileListOptions } from "@/types/options.ts";
import "@/assets/css/pangju.css";
import {
  isBlob,
  isNil,
  isFunction,
  isNumber,
  isString,
  isNotNil,
  isPromise,
  isFile,
  isPlainObject,
} from "es-toolkit/predicate";
import {
  isNotEmptyArray,
  isNotBlankString,
  isNotEmptyString,
} from "@pangju666/utils/predicate";

const DEFAULT_HEIGHT = 300 as const;

const props = withDefaults(defineProps<FileListOptions>(), {
  data: undefined,
  types: undefined,
  onLoad: undefined,
  noMore: undefined,
  title: "文件列表",
  height: DEFAULT_HEIGHT,
  showDescriptions: true,
  showId: true,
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
  coverPlaceholderIcon: Image,
  coverLazy: false,
  cardSize: "small",
  cardHoverable: true,
  cardBordered: true,
  filter: undefined,
  customDownload: undefined,
  idLabel: "文件编号",
  emptyDescriptionContent: "暂无",
  searchPlaceholder: "请输入文件名或文件编号",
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

const fileCardListHeightValue = computed(() => {
  if (isNumber(props.height)) {
    return `${props.height}px`;
  } else if (isNotBlankString(props.height)) {
    return props.height;
  } else {
    return `${DEFAULT_HEIGHT}px`;
  }
});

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

    if (isNotEmptyString(keyword)) {
      if (isNotBlankString(item?.name)) {
        flag = item.name.includes(keyword);
      }

      if (!flag && isNotBlankString(item?.id)) {
        flag = item.id.includes(keyword);
      }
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
  if (isFunction(props.customDownload)) {
    props.customDownload(fileItem);
  } else {
    let filename = isNotBlankString(fileItem?.originalName)
      ? fileItem?.originalName
      : undefined;

    if (isNil(filename) && isFile(fileItem?.source)) {
      filename = isNotBlankString(fileItem?.source.name)
        ? fileItem?.source.name
        : undefined;
    }

    if (isNil(filename) && isNotBlankString(fileItem?.name)) {
      filename = fileItem?.name;
    }

    if (isBlob(fileItem?.source)) {
      const downloadUrl = URL.createObjectURL(fileItem?.source);
      downloadFile(downloadUrl, filename);
      setTimeout(() => URL.revokeObjectURL(downloadUrl), 0);
    } else {
      downloadFile(fileItem?.source, filename);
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

function getFileItemName(fileItem: FileItem) {
  return isNotBlankString(fileItem?.name) ? fileItem?.name : undefined;
}

function getFileItemSize(fileItem: FileItem) {
  if (isBlob(fileItem?.source)) {
    return fileItem.source.size;
  } else if (isNumber(fileItem?.size)) {
    return fileItem.size;
  } else {
    return 0;
  }
}

function getFileItemType(type?: FileType) {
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

    options.set(value, getFileItemType(item) ?? value);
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

    options.set(value, getFileItemType(type) ?? value);
  });

  fileTypesOptions.value = Array.from(options, ([value, label]) => ({
    label,
    value,
  }));
}

async function applyData(data: NonNullable<Data<FileItem>>) {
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

async function applyTypes(types: NonNullable<Data<FileType>>) {
  try {
    setFileTypesOptionsFromTypes((await getResult<FileType[]>(types)) ?? []);
  } catch (e) {
    console.error("读取文件类型失败:", e);
    fileTypesOptions.value = [];
  }
}

function getFileTagType(tag?: FileTag) {
  if (isNil(tag) || !isPlainObject(tag)) {
    return "info";
  }
  return isNotBlankString(tag?.type) ? tag?.type : "info";
}

function getFileItemTags(fileItem: FileItem) {
  if (isNotEmptyArray(fileItem?.tags)) {
    return fileItem.tags.filter(
      (tag) =>
        isNotNil(tag) &&
        (isNotBlankString(tag) || isNotBlankString(tag?.value)),
    );
  }
  return [];
}

function getFileItemDescriptions(fileItem: FileItem) {
  if (isNotEmptyArray(fileItem?.descriptions)) {
    return fileItem.descriptions.filter(
      (description) =>
        isNotNil(description) && isNotBlankString(description?.label),
    );
  }
  return [];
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
          :placeholder="searchPlaceholder"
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
                <div
                  v-if="getFileItemName(fileItem)"
                  style="margin-right: 10px"
                >
                  <n-ellipsis>
                    {{ getFileItemName(fileItem) }}
                  </n-ellipsis>
                </div>
              </slot>
            </template>
            <template #header-extra>
              <slot name="card-header-extra" :file-item="fileItem">
                <n-tag
                  v-if="showType && getFileItemType(fileItem?.type)"
                  :bordered="false"
                  type="info"
                  size="small"
                >
                  {{ getFileItemType(fileItem?.type) }}
                </n-tag>
              </slot>
            </template>
            <template #cover>
              <slot name="card-cover" :file-item="fileItem">
                <div
                  v-if="showCover"
                  class="pangju-h-center"
                  style="padding: 10px"
                >
                  <n-image
                    :lazy="coverLazy"
                    preview-disabled
                    :object-fit="coverObjectFit"
                    :height="coverHeight"
                    :src="
                      isNotBlankString(fileItem?.cover)
                        ? fileItem?.cover
                        : undefined
                    "
                    @click="emits('click-file', fileItem)"
                  >
                    <template #placeholder>
                      <n-icon
                        :size="coverHeight"
                        :component="coverPlaceholderIcon"
                      />
                    </template>
                    <template #error>
                      <img
                        v-if="isNotBlankString(coverFallbackSrc)"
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
                </div>
              </slot>
            </template>
            <template #footer>
              <slot name="card-footer" :file-item="fileItem">
                <n-space
                  v-if="showTags && isNotEmptyArray(fileItem?.tags)"
                  class="file-tags"
                >
                  <n-tag
                    v-for="(tag, j) in getFileItemTags(fileItem)"
                    :key="'file-item-tag-' + i + '-' + j"
                    :type="getFileTagType(tag)"
                    size="small"
                  >
                    <span>{{ isString(tag) ? tag : tag?.value }}</span>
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
                      style="margin-right: 10px"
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
                    <div v-if="getFileItemSize(fileItem) > 0">
                      {{ formatByteSize(getFileItemSize(fileItem)) }}
                    </div>
                  </slot>
                </div>
              </slot>
            </template>
            <template #default>
              <slot name="card-default" :file-item="fileItem">
                <div v-if="showDescriptions" class="file-descriptions">
                  <div v-if="showId" class="file-description-item">
                    <div
                      v-if="isNotBlankString(fileItem?.id)"
                      class="file-description-item-label"
                    >
                      {{ idLabel }}
                    </div>
                    <n-ellipsis>
                      {{ fileItem?.id }}
                    </n-ellipsis>
                  </div>
                  <div
                    v-for="(description, j) in getFileItemDescriptions(
                      fileItem,
                    )"
                    :key="'file-item-description-' + i + '-' + j"
                    class="file-description-item"
                  >
                    <div class="file-description-item-label">
                      {{ description.label }}
                    </div>
                    <n-ellipsis>
                      {{
                        isNotEmptyString(description?.content)
                          ? description.content
                          : emptyDescriptionContent
                      }}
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
                <n-skeleton width="30px" style="margin-right: 10px">
                </n-skeleton>
                <n-skeleton width="30px"> </n-skeleton>
              </div>
            </template>
            <template #default>
              <n-skeleton style="margin-bottom: 5px"> </n-skeleton>
              <n-skeleton style="margin-bottom: 5px"> </n-skeleton>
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
    min-height: v-bind(fileCardListHeightValue);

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

          .file-description-item-label {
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
