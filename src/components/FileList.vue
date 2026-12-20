<script lang="ts" setup>
import { computed, onMounted, watch, ref, onUnmounted } from "vue";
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
import { debounce } from "es-toolkit/function";
import { uniq, uniqBy, flatMap, intersection } from "es-toolkit/array";
import { formatByteSize } from "@pangju666/utils/file";
import { downloadFile } from "@pangju666/utils/dom";
import type {
  DataSource,
  FileItem,
  FileTag,
  FileType,
} from "@/types/common.ts";
import { Image, Search } from "@vicons/ionicons5";
import type { FileListProps } from "@/types/options.ts";
import "@/assets/css/pangju.css";
import {
  isBlob,
  isNil,
  isFunction,
  isNumber,
  isString,
  isNotNil,
  isFile,
  isPlainObject,
} from "es-toolkit/predicate";
import {
  isNotEmptyArray,
  isNotBlankString,
  isNotEmptyString,
} from "@pangju666/utils/predicate";
import { getData } from "@/utils/utils.ts";

/** 列表区域默认高度（px）。 */
const DEFAULT_HEIGHT = 300 as const;

const props = withDefaults(defineProps<FileListProps>(), {
  data: undefined,
  types: undefined,
  tags: undefined,
  onLoad: undefined,
  noMore: undefined,
  debounce: true,
  debounceMs: 300,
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
  showTypeFilter: true,
  showTagFilter: true,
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
  /** 点击列表项，`file` 为当前文件项 */
  (e: "click-file", file: FileItem): void;
}>();

let debounceSearch = debounce(
  (keyword?: string, types?: string[], tags?: string[]) => {
    if (isFunction(props.onLoad)) {
      loadFileItemList(keyword, types, tags);
    } else {
      filterFileItemList(keyword, types, tags);
    }
  },
  props.debounceMs,
);

watch(
  () => props.data,
  (newVal) => {
    if (!isFunction(props.onLoad)) {
      setFileItemList(newVal);
    }
  },
);

watch(
  () => props.types,
  (newVal) => {
    if (isNotNil(newVal)) {
      setFileTypesOptions(newVal);
    } else {
      setFileTypesOptionsFromData(sourceFileItems.value);
    }
  },
);

watch(
  () => props.tags,
  (newVal) => {
    if (isNotNil(newVal)) {
      setFileTagsOptions(newVal);
    } else {
      setFileTagsOptionsFromData(sourceFileItems.value);
    }
  },
);

watch(
  () => props.debounceMs,
  (newVal) => {
    debounceSearch.cancel();

    debounceSearch = debounce(
      (keyword?: string, types?: string[], tags?: string[]) => {
        if (isFunction(props.onLoad)) {
          loadFileItemList(keyword, types, tags);
        } else {
          filterFileItemList(keyword, types, tags);
        }
      },
      newVal,
    );
  },
);

const sourceFileItems = ref<FileItem[]>([]);

const fileItemListLoading = ref<boolean>(false);
const fileItemList = ref<FileItem[]>([]);

let requestId = 0;
const currentPage = ref<number>(1);
const internalNoMore = ref<boolean>(false);

const searchInputModelValue = ref<string>();
const searchKeyword = ref<string>();

const fileTypesLoading = ref<boolean>(false);
const selectFileTypes = ref<string[]>([]);
const fileTypesOptions = ref<{ label: string; value: string }[]>([]);

watch(
  () => selectFileTypes.value,
  (val) => {
    if (props.debounce) {
      debounceSearch(searchKeyword.value, val, selectFileTags.value);
    } else {
      if (isFunction(props.onLoad)) {
        loadFileItemList(searchKeyword.value, val, selectFileTags.value);
      } else {
        filterFileItemList(searchKeyword.value, val, selectFileTags.value);
      }
    }
  },
);

const fileTagsLoading = ref<boolean>(false);
const selectFileTags = ref<string[]>([]);
const fileTagsOptions = ref<{ label: string; value: string }[]>([]);

watch(
  () => selectFileTags.value,
  (val) => {
    if (props.debounce) {
      debounceSearch(searchKeyword.value, selectFileTypes.value, val);
    } else {
      if (isFunction(props.onLoad)) {
        loadFileItemList(searchKeyword.value, selectFileTypes.value, val);
      } else {
        filterFileItemList(searchKeyword.value, selectFileTypes.value, val);
      }
    }
  },
);

const isEmpty = computed(
  () => fileItemList.value.length === 0 && !fileItemListLoading.value,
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

const fileCardListHeightValue = computed(() => {
  if (isNumber(props.height)) {
    return `${props.height}px`;
  } else if (isNotBlankString(props.height)) {
    return props.height;
  } else {
    return `${DEFAULT_HEIGHT}px`;
  }
});

async function setFileTagsOptions(data: DataSource<string>) {
  fileTagsLoading.value = true;
  selectFileTags.value = [];
  fileTagsOptions.value = [];

  let fileTags;
  try {
    fileTags = await getData(data);
  } catch (e) {
    fileTagsLoading.value = false;

    console.error("读取文件标签列表失败:", e);
    return;
  }

  fileTagsOptions.value = uniq(
    fileTags
      .filter((fileTag) => isNotBlankString(fileTag))
      .map((tag) => ({
        label: tag,
        value: tag,
      })),
  );

  fileTagsLoading.value = false;
}

function setFileTagsOptionsFromData(fileItems: FileItem[]) {
  fileTagsLoading.value = true;
  selectFileTags.value = [];
  fileTagsOptions.value = [];

  fileTagsOptions.value = uniq(
    flatMap(
      fileItems.filter((fileItem) => isNotEmptyArray(fileItem?.tags)),
      (fileItem) => fileItem?.tags,
    )
      .map((tag) => {
        if (isNotBlankString(tag)) {
          return tag;
        } else if (isNotBlankString(tag?.value)) {
          return tag?.value;
        } else {
          return undefined;
        }
      })
      .filter((tag) => isNotNil(tag)),
  ).map((tag) => ({
    label: tag,
    value: tag,
  }));

  fileTagsLoading.value = false;
}

async function setFileTypesOptions(data: DataSource<FileType>) {
  fileTypesLoading.value = true;
  selectFileTypes.value = [];
  fileTypesOptions.value = [];

  let fileTypes;
  try {
    fileTypes = await getData(data);
  } catch (e) {
    fileTypesLoading.value = false;

    console.error("读取文件类型列表失败:", e);
    return;
  }

  fileTypesOptions.value = uniqBy(
    fileTypes
      .map((fileType) => {
        if (isNotBlankString(fileType)) {
          return {
            label: fileType,
            value: fileType,
          };
        } else if (isNotBlankString(fileType?.value)) {
          return {
            label: isNotBlankString(fileType?.label)
              ? fileType?.label
              : fileType?.value,
            value: fileType?.value,
          };
        }
        return undefined;
      })
      .filter((fileType) => isNotNil(fileType)),
    (fileTypeOption) => fileTypeOption.value,
  );

  fileTypesLoading.value = false;
}

function setFileTypesOptionsFromData(fileItems: FileItem[]) {
  fileTypesLoading.value = true;
  selectFileTypes.value = [];
  fileTypesOptions.value = [];

  fileTypesOptions.value = uniqBy(
    fileItems
      .map((fileItem) => {
        if (isNotBlankString(fileItem?.type)) {
          return {
            label: fileItem?.type,
            value: fileItem?.type,
          };
        } else if (isNotBlankString(fileItem?.type?.value)) {
          return {
            label: isNotBlankString(fileItem?.type?.label)
              ? fileItem?.type?.label
              : fileItem?.type?.value,
            value: fileItem?.type?.value,
          };
        }
        return undefined;
      })
      .filter((fileType) => isNotNil(fileType)),
    (fileTypeOption) => fileTypeOption.value,
  );

  fileTypesLoading.value = false;
}

async function setFileItemList(data?: DataSource<FileItem>) {
  if (isNil(data)) {
    searchKeyword.value = undefined;
    searchInputModelValue.value = undefined;
    selectFileTypes.value = [];
    selectFileTags.value = [];

    sourceFileItems.value = [];
    fileItemList.value = [];
    if (isNil(props.types)) {
      fileTypesOptions.value = [];
    }
    if (isNil(props.tags)) {
      fileTagsOptions.value = [];
    }
    return;
  }

  try {
    fileItemListLoading.value = true;
    sourceFileItems.value = [];
    fileItemList.value = [];

    sourceFileItems.value = await getData(data);
    fileItemListLoading.value = false;
  } catch (e) {
    fileItemListLoading.value = false;

    console.error("读取文件列表数据失败:", e);
  }

  fileItemList.value = sourceFileItems.value;

  if (isNil(props.types)) {
    setFileTypesOptionsFromData(sourceFileItems.value);
  }

  if (isNil(props.tags)) {
    setFileTagsOptionsFromData(sourceFileItems.value);
  }
}

async function loadFileItemList(
  keyword?: string,
  types?: string[],
  tags?: string[],
  reset = true,
) {
  if (!isFunction(props.onLoad)) {
    return;
  }
  if (!reset && fileItemListLoading.value) {
    return;
  }
  if (!reset && isNoMore.value) {
    return;
  }

  const currentRequestId = reset ? ++requestId : requestId;

  if (reset) {
    fileItemList.value = [];
    currentPage.value = 1;
    internalNoMore.value = false;
  }

  fileItemListLoading.value = true;
  try {
    const data = await getData(
      props.onLoad(currentPage.value, types ?? [], tags ?? [], keyword),
    );

    if (currentRequestId !== requestId) {
      return;
    }

    if (data.length === 0) {
      internalNoMore.value = true;
    } else {
      fileItemList.value.push(...data);
      ++currentPage.value;
    }
  } catch (e) {
    if (currentRequestId !== requestId) {
      return;
    }
    if (reset) {
      fileItemList.value = [];
    }
    console.error("加载文件列表失败:", e);
  } finally {
    if (currentRequestId === requestId) {
      fileItemListLoading.value = false;
    }
  }
}

function search() {
  if (props.debounce) {
    debounceSearch(
      searchKeyword.value,
      selectFileTypes.value,
      selectFileTags.value,
    );
  } else {
    if (isFunction(props.onLoad)) {
      loadFileItemList(
        searchKeyword.value,
        selectFileTypes.value,
        selectFileTags.value,
      );
    } else {
      filterFileItemList(
        searchKeyword.value,
        selectFileTypes.value,
        selectFileTags.value,
      );
    }
  }
}

function filterFileItemList(
  keyword?: string,
  types?: string[],
  tags?: string[],
) {
  fileItemList.value = sourceFileItems.value.filter((item) => {
    if (isFunction(props.filter)) {
      return props.filter(item, types, tags, keyword);
    }

    let flag = true;

    if (isNotEmptyString(keyword)) {
      if (!isNotEmptyString(item?.name) && !isNotEmptyString(item?.id)) {
        flag = false;
      } else {
        if (isNotEmptyString(item?.name)) {
          flag = item.name.includes(keyword);
        }

        if (!flag && isNotEmptyString(item?.id)) {
          flag = item.id.includes(keyword);
        }
      }
    }

    if (isNotEmptyArray(types)) {
      let type = "";
      if (isNotEmptyString(item?.type)) {
        type = item.type;
      } else if (isNotEmptyString(item?.type?.value)) {
        type = item?.type?.value;
      }

      flag = flag && types.includes(type);
    }

    if (isNotEmptyArray(tags)) {
      if (isNotEmptyArray(item?.tags)) {
        const fileTags = item?.tags
          .map((tag) => {
            if (isNotEmptyString(tag)) {
              return tag;
            } else if (isNotEmptyString(tag?.value)) {
              return tag?.value;
            }
          })
          .filter((tag) => isNotNil(tag));

        flag = flag && intersection(fileTags, tags).length > 0;
      } else {
        flag = false;
      }
    }

    return flag;
  });
}

function handleLoadScroll() {
  if (
    isNoMore.value ||
    !isFunction(props.onLoad) ||
    fileItemListLoading.value
  ) {
    return;
  }
  loadFileItemList(
    searchKeyword.value,
    selectFileTypes.value,
    selectFileTags.value,
    false,
  );
}

function handleClickSearchInput() {
  searchKeyword.value = searchInputModelValue.value;

  search();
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
      setTimeout(() => URL.revokeObjectURL(downloadUrl), 1000);
    } else {
      downloadFile(fileItem?.source, filename);
    }
  }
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

function getFileItemCardKey(fileItem: FileItem, index: number) {
  if (isNotBlankString(fileItem?.id)) {
    return `file-item-card-${fileItem?.id}`;
  }
  return `file-item-card-${index}`;
}

onMounted(() => {
  if (isNotNil(props.types)) {
    setFileTypesOptions(props.types);
  }

  if (isNotNil(props.tags)) {
    setFileTagsOptions(props.tags);
  }

  if (!isFunction(props.onLoad) && isNotNil(props.data)) {
    setFileItemList(props.data);
  } else {
    internalNoMore.value = false;
    loadFileItemList();
  }
});

onUnmounted(() => {
  debounceSearch.cancel();

  // 使在途请求的响应失效
  ++requestId;
});

defineExpose({
  search,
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
          v-model:value="searchInputModelValue"
          round
          clearable
          :placeholder="searchPlaceholder"
          @keydown.enter="handleClickSearchInput"
          @clear="handleClickSearchInput"
        >
          <template #suffix>
            <n-icon
              :size="24"
              class="pangju-cursor-pointer"
              @click="handleClickSearchInput"
            >
              <Search />
            </n-icon>
          </template>
        </n-input>
      </div>
    </slot>
    <slot v-if="showTypeFilter" name="type-filter">
      <div class="label-select">
        <n-select
          v-model:value="selectFileTypes"
          multiple
          :loading="fileTypesLoading"
          placeholder="请选择文件类型"
          :options="fileTypesOptions"
        />
      </div>
    </slot>
    <slot v-if="showTagFilter" name="tag-filter">
      <div class="label-select">
        <n-select
          v-model:value="selectFileTags"
          multiple
          :loading="fileTagsLoading"
          placeholder="请选择文件标签"
          :options="fileTagsOptions"
        />
      </div>
    </slot>
    <div class="file-card-list">
      <n-infinite-scroll
        class="pangju-h-100"
        :distance="10"
        @load="handleLoadScroll"
      >
        <slot name="list" :file-list="fileItemList">
          <n-card
            v-for="(fileItem, index) in fileItemList"
            :key="getFileItemCardKey(fileItem, index)"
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
                    :key="'file-item-tag-' + index + '-' + j"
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
                  <div
                    v-if="showId && isNotBlankString(fileItem?.id)"
                    class="file-description-item"
                  >
                    <div class="file-description-item-label">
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
                    :key="'file-item-description-' + index + '-' + j"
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
        <slot v-if="fileItemListLoading" name="loading">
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
