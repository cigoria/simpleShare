<template>
  <div class="w-80 md:w-96 flex-shrink-0 flex flex-col h-full bg-black/20">
    <!-- Filter Pills & Sorting Header -->
    <div class="p-3 border-b border-[#333] bg-black/30 flex flex-col gap-2.5 flex-shrink-0">
      <div class="flex items-center justify-between">
        <span class="text-xs font-bold uppercase tracking-wider text-gray-400">
          Files & Folders ({{ items.length }})
        </span>
        <button
          @click="$emit('toggle-sort')"
          class="text-xs text-gray-400 hover:text-primary-button flex items-center gap-1 transition-colors cursor-pointer"
          :title="'Sorted by ' + sortBy + ' (' + (sortAsc ? 'asc' : 'desc') + ')'"
        >
          <span class="capitalize">{{ sortBy }}</span>
          <span class="material-icons-outlined text-xs">
            {{ sortAsc ? 'arrow_upward' : 'arrow_downward' }}
          </span>
        </button>
      </div>

      <!-- Type filter pills -->
      <div class="flex items-center gap-1.5 overflow-x-auto pb-0.5">
        <button
          v-for="filter in ['all', 'folders', 'files']"
          :key="filter"
          @click="$emit('update:activeTypeFilter', filter)"
          class="px-2.5 py-1 rounded-md text-xs font-medium capitalize transition-colors cursor-pointer whitespace-nowrap"
          :class="activeTypeFilter === filter
            ? 'bg-primary-button text-black'
            : 'bg-black/40 text-gray-400 hover:text-white border border-[#444]'"
        >
          {{ filter }}
        </button>
      </div>
    </div>

    <!-- Column 1 Items List -->
    <div class="flex-1 overflow-y-auto divide-y divide-[#2a2a2a]">
      <div
        v-for="item in items"
        :key="item.code"
        class="group flex items-center justify-between px-4 py-3 text-sm cursor-pointer transition-colors"
        :class="{
          'bg-primary-button/20 border-l-4 border-primary-button text-white': isRowActive(item),
          'hover:bg-white/5 text-gray-300': !isRowActive(item),
          'bg-primary-button/10': isItemSelected(item.code) && !isRowActive(item)
        }"
        @click="$emit('item-click', item)"
      >
        <!-- Left: Checkbox + Icon + Name -->
        <div class="flex items-center gap-3 min-w-0 flex-1 pr-2">
          <input
            type="checkbox"
            :checked="isItemSelected(item.code)"
            @change="$emit('toggle-selection', item.code)"
            @click.stop
            class="w-4 h-4 rounded border-gray-600 bg-gray-800 text-primary-button focus:ring-0 cursor-pointer flex-shrink-0"
          />

          <span
            class="material-icons-outlined text-xl flex-shrink-0"
            :class="item.type === 'group' ? 'text-primary-button' : getFileIconColor(item)"
          >
            {{ item.type === 'group' ? 'folder' : getFileIcon(item) }}
          </span>

          <div class="min-w-0 flex-1">
            <p class="truncate font-medium text-sm text-white">
              {{ fixFilename(item.name) }}
            </p>
            <p class="text-xs text-gray-500 truncate">
              {{ item.code }}
            </p>
          </div>
        </div>

        <!-- Right: Badge / Size / Arrow -->
        <div class="flex items-center gap-2 flex-shrink-0">
          <template v-if="item.type === 'group'">
            <span class="text-xs px-2 py-0.5 rounded-full bg-primary-button/20 text-primary-button font-medium">
              {{ item.fileCount || (item.files ? item.files.length : 0) }} files
            </span>
            <span
              class="material-icons-outlined text-lg text-gray-400 group-hover:text-primary-button transition-colors"
            >
              chevron_right
            </span>
          </template>
          <template v-else>
            <span class="text-xs text-gray-400">
              {{ item.formattedSize }}
            </span>
          </template>
        </div>
      </div>

      <!-- Empty list state -->
      <div
        v-if="items.length === 0"
        class="p-10 text-center text-gray-500 text-sm flex flex-col items-center justify-center gap-2"
      >
        <span class="material-icons-outlined text-4xl text-gray-600">search_off</span>
        <p>No files or folders found</p>
      </div>
    </div>
  </div>
</template>

<script>
import {
  fixFilename,
  getFileIcon,
  getFileIconColor,
} from "../utils/myFilesHelpers.js";

export default {
  name: "MyFilesRootList",
  props: {
    items: {
      type: Array,
      default: () => [],
    },
    activeFolder: {
      type: Object,
      default: null,
    },
    selectedItem: {
      type: Object,
      default: null,
    },
    selectedItems: {
      type: Set,
      default: () => new Set(),
    },
    sortBy: {
      type: String,
      default: "name",
    },
    sortAsc: {
      type: Boolean,
      default: true,
    },
    activeTypeFilter: {
      type: String,
      default: "all",
    },
  },
  emits: [
    "item-click",
    "toggle-selection",
    "toggle-sort",
    "update:activeTypeFilter",
  ],
  methods: {
    fixFilename,
    getFileIcon,
    getFileIconColor,
    isItemSelected(code) {
      return this.selectedItems.has(code);
    },
    isRowActive(item) {
      if (this.activeFolder && this.activeFolder.code === item.code) return true;
      if (this.selectedItem && this.selectedItem.code === item.code) return true;
      return false;
    },
  },
};
</script>
