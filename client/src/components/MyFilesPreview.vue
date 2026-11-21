<template>
  <div class="flex-1 min-w-[340px] flex flex-col h-full bg-black/40 overflow-y-auto p-6">
    <!-- WHEN AN ITEM IS SELECTED -->
    <template v-if="selectedItem">
      <div class="max-w-2xl mx-auto w-full flex flex-col gap-6">
        <!-- Visual Media Preview Container -->
        <div
          class="w-full bg-black/50 border border-[#444] rounded-2xl p-6 flex items-center justify-center min-h-[260px] relative overflow-hidden shadow-xl"
        >
          <!-- Image Preview -->
          <template v-if="getPreviewType(selectedItem) === 'image'">
            <div class="relative max-h-[320px] flex items-center justify-center w-full group">
              <img
                :src="'/files/' + selectedItem.code + '?preview=true'"
                :alt="selectedItem.name"
                class="max-h-[300px] max-w-full rounded-xl object-contain shadow-lg"
                loading="lazy"
              />
              <a
                :href="'/files/' + selectedItem.code + '?preview=true'"
                target="_blank"
                class="absolute bottom-3 right-3 bg-primary-button text-black px-3 py-1.5 rounded-lg text-xs font-semibold opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-1.5 shadow-md"
              >
                <span class="material-icons-outlined text-sm">open_in_new</span>
                <span>Full size</span>
              </a>
            </div>
          </template>

          <!-- Video Preview -->
          <template v-else-if="getPreviewType(selectedItem) === 'video'">
            <div class="w-full flex items-center justify-center">
              <video
                controls
                :src="'/files/' + selectedItem.code + '?preview=true'"
                class="max-h-[320px] w-full rounded-xl bg-black shadow-lg"
              ></video>
            </div>
          </template>

          <!-- Audio Preview -->
          <template v-else-if="getPreviewType(selectedItem) === 'audio'">
            <div class="w-full flex flex-col items-center justify-center py-6 gap-4">
              <div class="w-24 h-24 rounded-2xl bg-secondary-button/20 border border-secondary-button/40 flex items-center justify-center shadow-lg">
                <span class="material-icons-outlined text-5xl text-secondary-button">audiotrack</span>
              </div>
              <audio
                controls
                :src="'/files/' + selectedItem.code + '?preview=true'"
                class="w-full max-w-md mt-2"
              ></audio>
            </div>
          </template>

          <!-- PDF Preview -->
          <template v-else-if="getPreviewType(selectedItem) === 'pdf'">
            <div class="w-full h-[320px] flex flex-col">
              <iframe
                :src="'/files/' + selectedItem.code + '?preview=true'"
                class="w-full h-full rounded-xl border border-[#444] bg-[#222]"
              ></iframe>
            </div>
          </template>

          <!-- Text / Code Preview -->
          <template v-else-if="getPreviewType(selectedItem) === 'text'">
            <div class="w-full h-[300px] flex flex-col text-left">
              <div v-if="textLoading" class="flex-1 flex items-center justify-center text-gray-400 text-sm gap-2">
                <span class="material-icons-outlined animate-spin text-base text-primary-button">refresh</span>
                Loading preview...
              </div>
              <pre
                v-else
                class="flex-1 w-full p-4 font-mono text-xs leading-relaxed text-gray-300 bg-black/60 rounded-xl border border-[#444] overflow-auto select-text"
              >{{ textContent || 'Empty file or preview unavailable.' }}</pre>
            </div>
          </template>

          <!-- Folder Graphic -->
          <template v-else-if="selectedItem.type === 'group'">
            <div class="flex flex-col items-center justify-center py-6 gap-3">
              <div class="w-24 h-24 rounded-2xl bg-primary-button/20 border border-primary-button/40 flex items-center justify-center shadow-lg">
                <span class="material-icons-outlined text-6xl text-primary-button">folder</span>
              </div>
              <span class="text-base font-bold text-white mt-1">
                {{ fixFilename(selectedItem.name) }}
              </span>
              <span class="text-xs px-2.5 py-0.5 rounded-full bg-primary-button/20 text-primary-button font-medium">
                {{ selectedItem.fileCount || (selectedItem.files ? selectedItem.files.length : 0) }} files inside
              </span>
            </div>
          </template>

          <!-- Generic File Graphic -->
          <template v-else>
            <div class="flex flex-col items-center justify-center py-8 gap-3">
              <div class="w-24 h-24 rounded-2xl bg-black/40 border border-[#444] flex items-center justify-center shadow-lg">
                <span
                  class="material-icons-outlined text-5xl"
                  :class="getFileIconColor(selectedItem)"
                >
                  {{ getFileIcon(selectedItem) }}
                </span>
              </div>
              <span class="text-xs uppercase tracking-wider font-bold text-gray-400">
                {{ (selectedItem.name || '').split('.').pop() || 'FILE' }}
              </span>
            </div>
          </template>
        </div>

        <!-- Details & Share Code Bar -->
        <div class="space-y-4">
          <!-- Name & Code -->
          <div>
            <h3 class="text-xl font-bold text-white break-words select-text">
              {{ fixFilename(selectedItem.name || selectedItem.original_name) }}
            </h3>

            <!-- SimpleShare Code Copy Bar -->
            <div class="flex items-center gap-2 mt-3">
              <div
                class="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-black/50 border border-[#444] text-sm font-mono text-primary-button cursor-pointer hover:border-primary-button transition-colors select-text"
                @click="copyCode(selectedItem.code)"
                title="Click to copy code"
              >
                <span class="font-bold tracking-wider">{{ selectedItem.code }}</span>
                <span class="material-icons-outlined text-sm">
                  {{ isCopied ? 'check' : 'content_copy' }}
                </span>
              </div>
              <span v-if="isCopied" class="text-xs text-ok font-medium">
                Copied!
              </span>
            </div>
          </div>

          <!-- Info Card -->
          <div class="bg-black/30 rounded-xl border border-[#444] p-4 text-sm space-y-3">
            <div class="text-xs font-bold text-gray-400 uppercase tracking-wider pb-2 border-b border-[#333]">
              File Information
            </div>

            <div class="flex justify-between items-center">
              <span class="text-gray-400">Type</span>
              <span class="text-white font-medium">
                {{ selectedItem.type === 'group' ? 'Folder / Group' : getKindLabel(selectedItem) }}
              </span>
            </div>

            <div class="flex justify-between items-center">
              <span class="text-gray-400">Size</span>
              <span class="text-white font-medium select-text">
                {{ selectedItem.formattedSize || formatBytes(selectedItem.size) }}
              </span>
            </div>

            <div class="flex justify-between items-center">
              <span class="text-gray-400">Date</span>
              <span class="text-white select-text">
                {{ selectedItem.formattedDate || formatItemDate(selectedItem.upload_date || selectedItem.date) }}
              </span>
            </div>

            <div class="flex justify-between items-center">
              <span class="text-gray-400">Location</span>
              <span class="text-white truncate max-w-[200px]">
                {{ activeFolder && selectedItem.type !== 'group' ? fixFilename(activeFolder.name) : 'Root' }}
              </span>
            </div>
          </div>

          <!-- SimpleShare Action Buttons -->
          <div class="flex flex-wrap gap-3 pt-2">
            <!-- Download Button -->
            <button
              v-if="selectedItem.type === 'group'"
              @click="$emit('download-group', selectedItem.code)"
              class="flex-1 bg-secondary-button text-black py-2.5 px-4 rounded-lg font-medium hover:opacity-80 transition-opacity flex items-center justify-center gap-2 cursor-pointer"
            >
              <span class="material-icons-outlined text-lg">download</span>
              <span>Download (.zip)</span>
            </button>
            <button
              v-else
              @click="$emit('download', selectedItem.code)"
              class="flex-1 bg-secondary-button text-black py-2.5 px-4 rounded-lg font-medium hover:opacity-80 transition-opacity flex items-center justify-center gap-2 cursor-pointer"
            >
              <span class="material-icons-outlined text-lg">download</span>
              <span>Download</span>
            </button>

            <!-- QR Code / Share Button -->
            <button
              @click="$emit('share', selectedItem.code, selectedItem.name)"
              class="bg-primary-button text-black py-2.5 px-4 rounded-lg font-medium hover:opacity-80 transition-opacity flex items-center justify-center gap-1.5 cursor-pointer"
              title="Show QR Code"
            >
              <span class="material-icons-outlined text-lg">qr_code</span>
              <span>Share</span>
            </button>

            <!-- Delete Button -->
            <button
              @click="$emit('delete', selectedItem.code)"
              class="bg-error text-black py-2.5 px-4 rounded-lg font-medium hover:opacity-80 transition-opacity flex items-center justify-center gap-1.5 cursor-pointer"
              title="Delete item"
            >
              <span class="material-icons-outlined text-lg">delete</span>
              <span>Delete</span>
            </button>
          </div>
        </div>
      </div>
    </template>

    <!-- WHEN NOTHING IS SELECTED -->
    <template v-else>
      <div class="flex-1 flex flex-col items-center justify-center text-center p-8 text-gray-500 gap-4 my-auto">
        <div class="w-20 h-20 rounded-2xl bg-black/40 border border-[#444] flex items-center justify-center shadow-lg">
          <span class="material-icons-outlined text-4xl text-primary-button">folder_open</span>
        </div>
        <div>
          <h4 class="text-base font-bold text-white uppercase tracking-wider">No Item Selected</h4>
          <p class="text-sm text-gray-400 max-w-sm mt-1">
            Select a file or folder from the list to view its live preview, details, and actions.
          </p>
        </div>

        <!-- Summary Card -->
        <div class="w-full bg-black/30 border border-[#444] rounded-xl p-4 text-left text-sm space-y-2.5 mt-4 max-w-sm">
          <div class="text-xs font-bold text-gray-400 uppercase tracking-wider pb-1.5 border-b border-[#333]">
            Overview
          </div>
          <div class="flex justify-between items-center text-gray-400">
            <span>Folders</span>
            <span class="text-white font-medium">{{ folderCount }}</span>
          </div>
          <div class="flex justify-between items-center text-gray-400">
            <span>Files</span>
            <span class="text-white font-medium">{{ totalFileCount }}</span>
          </div>
          <div class="flex justify-between items-center text-gray-400">
            <span>Total Size</span>
            <span class="text-white font-medium">{{ formatBytes(totalFilesSize) }}</span>
          </div>
        </div>
      </div>
    </template>
  </div>
</template>

<script>
import {
  fixFilename,
  getPreviewType,
  getKindLabel,
  getFileIcon,
  getFileIconColor,
  formatBytes,
  formatItemDate,
} from "../utils/myFilesHelpers.js";

export default {
  name: "MyFilesPreview",
  props: {
    selectedItem: {
      type: Object,
      default: null,
    },
    activeFolder: {
      type: Object,
      default: null,
    },
    folderCount: {
      type: Number,
      default: 0,
    },
    totalFileCount: {
      type: Number,
      default: 0,
    },
    totalFilesSize: {
      type: Number,
      default: 0,
    },
    textContent: {
      type: String,
      default: "",
    },
    textLoading: {
      type: Boolean,
      default: false,
    },
  },
  emits: ["download", "download-group", "share", "delete"],
  data() {
    return {
      isCopied: false,
      copyTimeout: null,
    };
  },
  watch: {
    "selectedItem.code"() {
      this.isCopied = false;
      if (this.copyTimeout) clearTimeout(this.copyTimeout);
    },
  },
  beforeUnmount() {
    if (this.copyTimeout) clearTimeout(this.copyTimeout);
  },
  methods: {
    fixFilename,
    getPreviewType,
    getKindLabel,
    getFileIcon,
    getFileIconColor,
    formatBytes,
    formatItemDate,
    async copyCode(code) {
      try {
        await navigator.clipboard.writeText(code);
        this.isCopied = true;
        if (this.copyTimeout) clearTimeout(this.copyTimeout);
        this.copyTimeout = setTimeout(() => {
          this.isCopied = false;
        }, 2000);
      } catch (err) {
        const textArea = document.createElement("textarea");
        textArea.value = code;
        document.body.appendChild(textArea);
        textArea.select();
        document.execCommand("copy");
        document.body.removeChild(textArea);

        this.isCopied = true;
        if (this.copyTimeout) clearTimeout(this.copyTimeout);
        this.copyTimeout = setTimeout(() => {
          this.isCopied = false;
        }, 2000);
      }
    },
  },
};
</script>
