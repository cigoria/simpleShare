<template>
  <transition name="column-slide">
    <div
      v-if="activeFolder"
      class="w-80 md:w-96 flex-shrink-0 flex flex-col h-full bg-black/30 border-r border-[#333]"
    >
      <!-- Folder Column Header -->
      <div
        class="p-3 border-b border-[#333] bg-black/40 flex items-center justify-between flex-shrink-0"
      >
        <div class="flex items-center gap-2 min-w-0 pr-2">
          <span class="material-icons-outlined text-primary-button text-xl flex-shrink-0">folder_open</span>
          <span class="font-bold text-sm text-white truncate">{{ fixFilename(activeFolder.name) }}</span>
          <span class="text-xs text-primary-button bg-primary-button/20 px-2 py-0.5 rounded-full flex-shrink-0 font-medium">
            {{ files.length }}
          </span>
        </div>
        <button
          @click="$emit('close')"
          class="text-gray-400 hover:text-white p-1 rounded-lg hover:bg-white/10 transition-colors cursor-pointer"
          title="Close folder column"
        >
          <span class="material-icons-outlined text-base">close</span>
        </button>
      </div>

      <!-- Folder Files List -->
      <div class="flex-1 overflow-y-auto divide-y divide-[#2a2a2a]">
        <div
          v-for="file in files"
          :key="file.code"
          class="group flex items-center justify-between px-4 py-3 text-sm cursor-pointer transition-colors"
          :class="{
            'bg-primary-button/20 border-l-4 border-primary-button text-white': selectedItem && selectedItem.code === file.code,
            'hover:bg-white/5 text-gray-300': !(selectedItem && selectedItem.code === file.code),
            'bg-primary-button/10': isItemSelected(file.code) && !(selectedItem && selectedItem.code === file.code)
          }"
          @click="$emit('file-click', file)"
        >
          <!-- Left: Checkbox + Icon + Name -->
          <div class="flex items-center gap-3 min-w-0 flex-1 pr-2">
            <input
              type="checkbox"
              :checked="isItemSelected(file.code)"
              @change="$emit('toggle-selection', file.code)"
              @click.stop
              class="w-4 h-4 rounded border-gray-600 bg-gray-800 text-primary-button focus:ring-0 cursor-pointer flex-shrink-0"
            />

            <span
              class="material-icons-outlined text-xl flex-shrink-0"
              :class="getFileIconColor(file)"
            >
              {{ getFileIcon(file) }}
            </span>

            <div class="min-w-0 flex-1">
              <p class="truncate font-medium text-sm text-white">
                {{ fixFilename(file.original_name || file.name) }}
              </p>
              <p class="text-xs text-gray-500 truncate">
                {{ file.code }}
              </p>
            </div>
          </div>

          <!-- Right: Size -->
          <span class="text-xs text-gray-400 flex-shrink-0">
            {{ file.formattedSize || formatBytes(file.size) }}
          </span>
        </div>

        <!-- Empty Folder State -->
        <div
          v-if="files.length === 0"
          class="p-10 text-center text-gray-500 text-sm flex flex-col items-center justify-center gap-2"
        >
          <span class="material-icons-outlined text-4xl text-gray-600">folder_open</span>
          <p>This folder is empty</p>
        </div>
      </div>
    </div>
  </transition>
</template>

<script>
import {
  fixFilename,
  getFileIcon,
  getFileIconColor,
  formatBytes,
} from "../utils/myFilesHelpers.js";

export default {
  name: "MyFilesFolderColumn",
  props: {
    activeFolder: {
      type: Object,
      default: null,
    },
    files: {
      type: Array,
      default: () => [],
    },
    selectedItem: {
      type: Object,
      default: null,
    },
    selectedItems: {
      type: Set,
      default: () => new Set(),
    },
  },
  emits: ["file-click", "toggle-selection", "close"],
  methods: {
    fixFilename,
    getFileIcon,
    getFileIconColor,
    formatBytes,
    isItemSelected(code) {
      return this.selectedItems.has(code);
    },
  },
};
</script>

<style scoped>
.column-slide-enter-active,
.column-slide-leave-active {
  transition: all 0.2s cubic-bezier(0.16, 1, 0.3, 1);
}

.column-slide-enter-from {
  opacity: 0;
  transform: translateX(-15px);
}

.column-slide-leave-to {
  opacity: 0;
  transform: translateX(-15px);
}
</style>
