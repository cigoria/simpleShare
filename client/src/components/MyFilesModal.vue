<template>
  <div
    v-if="visible"
    class="fixed inset-0 z-50 w-screen h-screen bg-[#181818] text-white flex flex-col font-sans select-none overflow-hidden animate-fade-in"
  >
    <!-- SimpleShare Top Header -->
    <MyFilesHeader
      :total-file-count="totalFileCount"
      :active-folder="activeFolder"
      :search-query="searchQuery"
      :is-all-selected="isAllSelected"
      @update:search-query="searchQuery = $event"
      @reset-to-root="resetToRoot"
      @toggle-select-all="toggleSelectAll"
      @close="$emit('close')"
    />

    <!-- Batch Actions Bar (when items selected) -->
    <MyFilesBatchBar
      v-if="selectedItems.size > 0"
      :selected-count="selectedItems.size"
      @clear-selection="clearSelection"
      @create-group="showGroupModal = true"
      @download-selected="downloadSelected"
      @delete-selected="deleteSelected"
    />

    <!-- Main Columns & Preview Layout -->
    <div class="flex-1 flex overflow-hidden divide-x divide-[#333]">
      <!-- COLUMN 1: Root Files & Folders List -->
      <MyFilesRootList
        :items="filteredRootItems"
        :active-folder="activeFolder"
        :selected-item="selectedItem"
        :selected-items="selectedItems"
        :sort-by="sortBy"
        :sort-asc="sortAsc"
        :active-type-filter="activeTypeFilter"
        @item-click="handleRootItemClick"
        @toggle-selection="toggleItemSelection"
        @toggle-sort="toggleSortOrder"
        @update:active-type-filter="activeTypeFilter = $event"
      />

      <!-- COLUMN 2: Folder Contents (opens to the right of Column 1 when a folder is clicked) -->
      <MyFilesFolderColumn
        :active-folder="activeFolder"
        :files="activeFolderFiles"
        :selected-item="selectedItem"
        :selected-items="selectedItems"
        @file-click="handleFolderFileClick"
        @toggle-selection="toggleItemSelection"
        @close="closeActiveFolder"
      />

      <!-- COLUMN 3: Rightmost File / Folder Preview & Actions -->
      <MyFilesPreview
        :selected-item="selectedItem"
        :active-folder="activeFolder"
        :folder-count="folderCount"
        :total-file-count="totalFileCount"
        :total-files-size="totalFilesSize"
        :text-content="textContent"
        :text-loading="textLoading"
        @download="$emit('download', $event)"
        @download-group="$emit('download-group', $event)"
        @share="showQR"
        @delete="handleDelete"
      />
    </div>

    <!-- Create Group Modal -->
    <MyFilesCreateGroupModal
      :visible="showGroupModal"
      :selected-count="selectedItems.size"
      :is-creating="isCreatingGroup"
      @close="showGroupModal = false"
      @confirm="confirmCreateGroup"
    />

    <!-- QR Code Modal -->
    <QrCodeModal
      :visible="showQrModal"
      :url="qrUrl"
      :label="qrLabel"
      @close="showQrModal = false"
    />
  </div>
</template>

<script>
import { useConfirm } from "../composables/useConfirm.js";
import { getPreviewType } from "../utils/myFilesHelpers.js";
import QrCodeModal from "./QrCodeModal.vue";
import MyFilesHeader from "./MyFilesHeader.vue";
import MyFilesBatchBar from "./MyFilesBatchBar.vue";
import MyFilesRootList from "./MyFilesRootList.vue";
import MyFilesFolderColumn from "./MyFilesFolderColumn.vue";
import MyFilesPreview from "./MyFilesPreview.vue";
import MyFilesCreateGroupModal from "./MyFilesCreateGroupModal.vue";

export default {
  name: "MyFilesModal",
  components: {
    QrCodeModal,
    MyFilesHeader,
    MyFilesBatchBar,
    MyFilesRootList,
    MyFilesFolderColumn,
    MyFilesPreview,
    MyFilesCreateGroupModal,
  },
  props: {
    visible: Boolean,
    files: {
      type: Array,
      default: () => [],
    },
    token: String,
  },
  emits: ["close", "download", "download-group", "delete", "group-created"],
  setup() {
    const { confirmDelete, confirm, confirmDeleteGroup } = useConfirm();

    return {
      confirmDelete,
      confirm,
      confirmDeleteGroup,
    };
  },
  data() {
    return {
      searchQuery: "",
      activeTypeFilter: "all", // all, folders, files
      sortBy: "name", // name, date, size
      sortAsc: true,
      activeFolder: null,
      selectedItem: null,
      selectedItems: new Set(),
      showGroupModal: false,
      isCreatingGroup: false,
      showQrModal: false,
      qrUrl: "",
      qrLabel: "",
      textContent: "",
      textLoading: false,
    };
  },
  computed: {
    folderCount() {
      return this.files.filter((item) => item.type === "group").length;
    },
    totalFileCount() {
      let count = 0;
      this.files.forEach((item) => {
        if (item.type === "group") {
          count += item.files ? item.files.length : (item.fileCount || 0);
        } else {
          count += 1;
        }
      });
      return count;
    },
    totalFilesSize() {
      return this.files.reduce((acc, item) => acc + (item.size || 0), 0);
    },
    activeFolderFiles() {
      if (!this.activeFolder || !this.activeFolder.files) return [];
      let items = [...this.activeFolder.files];
      if (this.searchQuery) {
        const query = this.searchQuery.toLowerCase();
        items = items.filter((f) => {
          const name = (f.original_name || f.name || "").toLowerCase();
          const code = (f.code || "").toLowerCase();
          return name.includes(query) || code.includes(query);
        });
      }
      return this.sortItems(items);
    },
    filteredRootItems() {
      let items = [...this.files];

      // Type filter
      if (this.activeTypeFilter === "folders") {
        items = items.filter((item) => item.type === "group");
      } else if (this.activeTypeFilter === "files") {
        items = items.filter((item) => item.type !== "group");
      }

      // Search query filter
      if (this.searchQuery) {
        const query = this.searchQuery.toLowerCase();
        const matched = [];
        this.files.forEach((item) => {
          const name = (item.name || item.original_name || "").toLowerCase();
          const code = (item.code || "").toLowerCase();
          if (name.includes(query) || code.includes(query)) {
            matched.push(item);
          } else if (item.type === "group" && item.files) {
            const hasChildMatch = item.files.some((f) => {
              const fName = (f.original_name || f.name || "").toLowerCase();
              const fCode = (f.code || "").toLowerCase();
              return fName.includes(query) || fCode.includes(query);
            });
            if (hasChildMatch) {
              matched.push(item);
            }
          }
        });
        items = matched;
      }

      return this.sortItems(items);
    },
    isAllSelected() {
      const allItems = this.getAllItems();
      return (
        allItems.length > 0 &&
        allItems.every((item) => this.selectedItems.has(item.code))
      );
    },
  },
  watch: {
    visible(newVal) {
      if (newVal) {
        if (!this.selectedItem && this.filteredRootItems.length > 0) {
          this.handleRootItemClick(this.filteredRootItems[0]);
        }
      } else {
        this.clearSelection();
      }
    },
    selectedItem(item) {
      if (item && item.type !== "group" && getPreviewType(item) === "text") {
        this.loadTextPreview(item.code);
      } else {
        this.textContent = "";
      }
    },
  },
  mounted() {
    window.addEventListener("keydown", this.handleKeyDown);
  },
  beforeUnmount() {
    window.removeEventListener("keydown", this.handleKeyDown);
  },
  methods: {
    handleKeyDown(e) {
      if (!this.visible) return;
      if (e.key === "Escape") {
        if (this.showGroupModal) {
          this.showGroupModal = false;
        } else if (this.showQrModal) {
          this.showQrModal = false;
        } else {
          this.$emit("close");
        }
      }
    },
    resetToRoot() {
      this.activeFolder = null;
      if (this.filteredRootItems.length > 0) {
        this.selectedItem = this.filteredRootItems[0];
      }
    },
    closeActiveFolder() {
      this.activeFolder = null;
    },
    handleRootItemClick(item) {
      if (item.type === "group") {
        this.activeFolder = item;
        this.selectedItem = item;
      } else {
        this.activeFolder = null;
        this.selectedItem = item;
      }
    },
    handleFolderFileClick(file) {
      this.selectedItem = file;
    },
    toggleSortOrder() {
      if (this.sortBy === "name") {
        this.sortBy = "date";
      } else if (this.sortBy === "date") {
        this.sortBy = "size";
      } else {
        this.sortBy = "name";
      }
    },
    sortItems(items) {
      return [...items].sort((a, b) => {
        if (this.sortBy === "name") {
          if (a.type === "group" && b.type !== "group") return -1;
          if (a.type !== "group" && b.type === "group") return 1;
        }

        if (this.sortBy === "name") {
          const nameA = (a.name || a.original_name || "").toLowerCase();
          const nameB = (b.name || b.original_name || "").toLowerCase();
          return this.sortAsc ? nameA.localeCompare(nameB) : nameB.localeCompare(nameA);
        } else if (this.sortBy === "date") {
          const dateA = new Date(a.date || a.upload_date || a.create_date || 0).getTime();
          const dateB = new Date(b.date || b.upload_date || b.create_date || 0).getTime();
          return this.sortAsc ? dateB - dateA : dateA - dateB;
        } else if (this.sortBy === "size") {
          const sizeA = a.size || 0;
          const sizeB = b.size || 0;
          return this.sortAsc ? sizeB - sizeA : sizeA - sizeB;
        }
        return 0;
      });
    },
    async loadTextPreview(code) {
      this.textContent = "";
      this.textLoading = true;
      try {
        const res = await fetch(`/files/${code}?preview=true`);
        if (res.ok) {
          const text = await res.text();
          this.textContent =
            text.length > 40000
              ? text.slice(0, 40000) + "\n\n... [Content truncated for preview]"
              : text;
        } else {
          this.textContent = "Preview unavailable for this file.";
        }
      } catch (err) {
        this.textContent = "Failed to load preview.";
      } finally {
        this.textLoading = false;
      }
    },
    showQR(code, name) {
      this.qrUrl = `${window.location.origin}/files/${code}`;
      this.qrLabel = name || code;
      this.showQrModal = true;
    },
    async handleDelete(code) {
      try {
        const item = this.getAllItems().find((f) => f.code === code);

        if (item?.type === "group") {
          const action = await this.confirmDeleteGroup(item.name);
          this.$emit("delete", code, action);
          if (this.activeFolder && this.activeFolder.code === code) {
            this.activeFolder = null;
          }
          if (this.selectedItem && this.selectedItem.code === code) {
            this.selectedItem = null;
          }
        } else {
          await this.confirmDelete("this file");
          this.$emit("delete", code);
          if (this.selectedItem && this.selectedItem.code === code) {
            this.selectedItem = null;
          }
        }
      } catch {
        // User cancelled deletion
      }
    },
    getAllItems() {
      const items = [];
      this.files.forEach((item) => {
        items.push(item);
        if (item.type === "group" && item.files) {
          item.files.forEach((file) => {
            items.push(file);
          });
        }
      });
      return items;
    },
    toggleItemSelection(code) {
      if (this.selectedItems.has(code)) {
        this.selectedItems.delete(code);
      } else {
        this.selectedItems.add(code);
      }
      this.selectedItems = new Set(this.selectedItems);
    },
    toggleSelectAll() {
      const allItems = this.getAllItems();
      if (this.isAllSelected) {
        this.selectedItems.clear();
      } else {
        allItems.forEach((item) => {
          this.selectedItems.add(item.code);
        });
      }
      this.selectedItems = new Set(this.selectedItems);
    },
    clearSelection() {
      this.selectedItems.clear();
      this.selectedItems = new Set(this.selectedItems);
    },
    async downloadSelected() {
      const selectedCodes = Array.from(this.selectedItems);
      for (const code of selectedCodes) {
        const link = document.createElement("a");
        link.href = "/files/" + code;
        link.style.display = "none";
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        await new Promise((resolve) => setTimeout(resolve, 100));
      }
      this.clearSelection();
    },
    async deleteSelected() {
      try {
        const selectedCodes = Array.from(this.selectedItems);
        const count = selectedCodes.length;
        await this.confirmDelete(`${count} selected item${count !== 1 ? "s" : ""}`);

        for (const code of selectedCodes) {
          this.$emit("delete", code);
        }
        this.clearSelection();
        this.selectedItem = null;
      } catch {
        // User cancelled
      }
    },
    async confirmCreateGroup(groupName) {
      if (this.selectedItems.size === 0) return;

      this.isCreatingGroup = true;

      try {
        const fileIds = Array.from(this.selectedItems).filter((code) => {
          const item = this.getAllItems().find((i) => i.code === code);
          return item && item.type !== "group";
        });

        if (fileIds.length === 0) {
          await this.confirm("Please select files (not folders) to create a group.");
          this.isCreatingGroup = false;
          return;
        }

        const response = await fetch("/create-group-from-files", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: this.token,
          },
          body: JSON.stringify({
            fileIds,
            groupName,
          }),
        });

        if (response.ok) {
          this.showGroupModal = false;
          this.clearSelection();
          this.$emit("group-created");
        } else {
          const error = await response.json();
          await this.confirm(error.error || "Failed to create group");
        }
      } catch (err) {
        console.error("Create group error:", err);
        await this.confirm("Network error while creating group");
      } finally {
        this.isCreatingGroup = false;
      }
    },
  },
};
</script>
