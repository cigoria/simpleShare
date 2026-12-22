<template>
  <header
    class="h-16 px-4 md:px-6 bg-black/40 backdrop-blur-md border-b border-[#333] flex items-center justify-between gap-3 md:gap-4 flex-shrink-0 z-20"
  >
    <!-- Left: Back Button, Title & Breadcrumbs -->
    <div class="flex items-center gap-2 md:gap-3 min-w-0 flex-shrink-0">
      <button
        @click="$emit('close')"
        class="text-gray-400 hover:text-white transition-colors p-1.5 rounded-lg hover:bg-white/10 flex items-center justify-center cursor-pointer"
        title="Back to Home (Esc)"
      >
        <span class="material-icons-outlined text-xl">arrow_back</span>
      </button>

      <div class="flex items-center gap-2">
        <span class="material-icons-outlined text-2xl text-primary-button hidden sm:inline">folder_shared</span>
        <h2
          @click="$emit('reset-to-root')"
          class="text-base md:text-lg font-bold tracking-wider uppercase cursor-pointer hover:text-primary-button transition-colors whitespace-nowrap"
        >
          My Files
        </h2>
      </div>

      <span class="text-xs px-2.5 py-0.5 rounded-full bg-primary-button/20 text-primary-button font-medium whitespace-nowrap">
        {{ totalFileCount }} files
      </span>

      <template v-if="activeFolder">
        <span class="text-gray-500 text-sm hidden sm:inline">/</span>
        <div class="hidden sm:flex items-center gap-1.5 text-sm font-semibold text-white bg-black/30 border border-[#444] px-3 py-1 rounded-lg truncate max-w-[150px] md:max-w-[200px]">
          <span class="material-icons-outlined text-base text-primary-button">folder</span>
          <span class="truncate">{{ fixFilename(activeFolder.name) }}</span>
        </div>
      </template>
    </div>

    <!-- Center: Search Input -->
    <div class="flex-1 max-w-xs md:max-w-md mx-2 md:mx-4 min-w-0">
      <div class="relative w-full">
        <span
          class="material-icons-outlined absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 text-sm pointer-events-none"
        >
          search
        </span>
        <input
          :value="searchQuery"
          @input="$emit('update:searchQuery', $event.target.value)"
          type="text"
          placeholder="Search files..."
          class="w-full bg-black/40 border border-[#444] rounded-lg text-sm text-white pl-9 pr-8 py-2 focus:border-primary-button focus:outline-none transition-colors placeholder-gray-500"
        />
        <button
          v-if="searchQuery"
          @click="$emit('update:searchQuery', '')"
          class="absolute right-2.5 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-white text-xs cursor-pointer"
        >
          ✕
        </button>
      </div>
    </div>

    <!-- Right: Controls & Back to Home Button -->
    <div class="flex items-center gap-2 md:gap-3 flex-shrink-0">
      <!-- Upload Button -->
      <button
        @click="$emit('upload')"
        class="px-2.5 md:px-3 py-2 rounded-lg bg-primary-button text-black hover:scale-105 transition-all text-xs font-semibold flex items-center gap-1.5 cursor-pointer shadow-sm hover:shadow-primary-button/40"
        title="Upload files"
      >
        <span class="material-icons-outlined text-sm">upload</span>
        <span class="hidden md:inline uppercase tracking-wider">Upload</span>
      </button>

      <!-- Select All Toggle -->
      <button
        @click="$emit('toggle-select-all')"
        class="px-2.5 md:px-3 py-2 rounded-lg border border-[#444] bg-black/30 hover:bg-black/50 text-xs font-medium text-gray-200 hover:text-white transition-colors flex items-center gap-1.5 cursor-pointer"
        :title="isAllSelected ? 'Deselect all' : 'Select all'"
      >
        <span class="material-icons-outlined text-sm text-primary-button">
          {{ isAllSelected ? 'check_box' : 'check_box_outline_blank' }}
        </span>
        <span class="hidden lg:inline">{{ isAllSelected ? 'Deselect All' : 'Select All' }}</span>
      </button>

      <!-- Close / Back Button -->
      <button
        @click="$emit('close')"
        class="bg-primary-button text-black border-none w-[38px] md:w-[42px] h-[38px] md:h-[42px] rounded-lg text-lg cursor-pointer tracking-[1px] flex items-center justify-center transition-all duration-200 hover:scale-105 hover:shadow-lg hover:shadow-primary-button/50"
        title="Back to Home (Esc)"
      >
        <span class="material-icons-outlined">close</span>
      </button>
    </div>
  </header>
</template>

<script>
import { fixFilename } from "../utils/myFilesHelpers.js";

export default {
  name: "MyFilesHeader",
  props: {
    totalFileCount: {
      type: Number,
      default: 0,
    },
    activeFolder: {
      type: Object,
      default: null,
    },
    searchQuery: {
      type: String,
      default: "",
    },
    isAllSelected: {
      type: Boolean,
      default: false,
    },
  },
  emits: [
    "reset-to-root",
    "update:searchQuery",
    "toggle-select-all",
    "close",
    "upload",
  ],
  methods: {
    fixFilename,
  },
};
</script>
