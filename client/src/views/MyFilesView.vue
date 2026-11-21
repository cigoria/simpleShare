<template>
  <div
    class="w-full h-screen bg-[#181818] text-white flex flex-col font-sans select-none overflow-hidden animate-fade-in"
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
      @upload="showUploadModal = true"
      @close="handleClose"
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
        @download="downloadFile"
        @download-group="downloadGroup"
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

    <!-- Upload Modal -->
    <UploadModal
      ref="uploadModalRef"
      :visible="showUploadModal"
      :token="sessionToken"
      @close="showUploadModal = false"
      @upload-file="handleFileUpload"
      @upload-success="handleUploadSuccess"
    />

    <!-- Full-page Drag & Drop Overlay -->
    <div
      v-if="isDragActive && !showUploadModal"
      class="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-black/60 backdrop-blur-sm p-6 pointer-events-none animate-fade-in"
    >
      <div
        class="w-full h-full border-4 border-dashed border-primary-button/80 rounded-[28px] flex flex-col items-center justify-center p-8 bg-primary-button/10 text-center shadow-[inset_0_0_60px_rgba(103,146,255,0.15)] transition-all duration-300"
      >
        <div
          class="w-24 h-24 mobile:w-16 mobile:h-16 mb-6 mobile:mb-4 rounded-full bg-primary-button/20 flex items-center justify-center animate-bounce-gentle"
        >
          <span
            class="material-icons-outlined text-6xl mobile:text-4xl text-primary-button"
            >cloud_upload</span
          >
        </div>
        <h2
          class="text-3xl mobile:text-2xl font-inter font-bold text-white mb-3"
        >
          <span style="color: #5ef78c">Drop</span> files or folders to
          <span style="color: #4c73f0">Upload</span>
        </h2>
        <p class="text-gray-300 font-inter text-lg mobile:text-sm max-w-md">
          Release files or folders anywhere to add them to your files
        </p>
      </div>
    </div>
  </div>
</template>

<script>
import { ref, computed, watch, onMounted, onUnmounted, nextTick } from "vue";
import { useRouter } from "vue-router";
import { useAuth } from "../composables/useAuth.js";
import { useFiles } from "../composables/useFiles.js";
import { useNotification } from "../composables/useNotification.js";
import { useConfirm } from "../composables/useConfirm.js";
import { getPreviewType } from "../utils/myFilesHelpers.js";
import {
  extractFilesFromDataTransfer,
  extractFilesFromClipboard,
} from "../utils/fileHelpers.js";
import QrCodeModal from "../components/QrCodeModal.vue";
import UploadModal from "../components/UploadModal.vue";
import MyFilesHeader from "../components/MyFilesHeader.vue";
import MyFilesBatchBar from "../components/MyFilesBatchBar.vue";
import MyFilesRootList from "../components/MyFilesRootList.vue";
import MyFilesFolderColumn from "../components/MyFilesFolderColumn.vue";
import MyFilesPreview from "../components/MyFilesPreview.vue";
import MyFilesCreateGroupModal from "../components/MyFilesCreateGroupModal.vue";

export default {
  name: "MyFilesView",
  components: {
    QrCodeModal,
    UploadModal,
    MyFilesHeader,
    MyFilesBatchBar,
    MyFilesRootList,
    MyFilesFolderColumn,
    MyFilesPreview,
    MyFilesCreateGroupModal,
  },
  setup() {
    const router = useRouter();
    const { sessionToken, isAuthenticated, verifyAccessToken } = useAuth();
    const {
      quotaInfo,
      files,
      updateQuotaDisplay,
      updateFilesDisplay,
      downloadFile: download,
      downloadGroup: downloadGroupFunc,
      deleteFile: deleteFileFunc,
      uploadFile: upload,
    } = useFiles();
    const { showNotification } = useNotification();
    const { confirmDelete, confirm, confirmDeleteGroup } = useConfirm();

    // View state
    const searchQuery = ref("");
    const activeTypeFilter = ref("all"); // all, folders, files
    const sortBy = ref("name"); // name, date, size
    const sortAsc = ref(true);
    const activeFolder = ref(null);
    const selectedItem = ref(null);
    const selectedItems = ref(new Set());
    const showGroupModal = ref(false);
    const isCreatingGroup = ref(false);
    const showQrModal = ref(false);
    const qrUrl = ref("");
    const qrLabel = ref("");
    const textContent = ref("");
    const textLoading = ref(false);
    const showUploadModal = ref(false);

    // Drag and drop state
    const isDragActive = ref(false);
    const uploadModalRef = ref(null);
    let dragCounter = 0;

    // Computed properties
    const folderCount = computed(() => {
      return files.value.filter((item) => item.type === "group").length;
    });

    const totalFileCount = computed(() => {
      let count = 0;
      files.value.forEach((item) => {
        if (item.type === "group") {
          count += item.files ? item.files.length : item.fileCount || 0;
        } else {
          count += 1;
        }
      });
      return count;
    });

    const totalFilesSize = computed(() => {
      return files.value.reduce((acc, item) => acc + (item.size || 0), 0);
    });

    const sortItems = (items) => {
      return [...items].sort((a, b) => {
        if (sortBy.value === "name") {
          if (a.type === "group" && b.type !== "group") return -1;
          if (a.type !== "group" && b.type === "group") return 1;
        }

        if (sortBy.value === "name") {
          const nameA = (a.name || a.original_name || "").toLowerCase();
          const nameB = (b.name || b.original_name || "").toLowerCase();
          return sortAsc.value
            ? nameA.localeCompare(nameB)
            : nameB.localeCompare(nameA);
        } else if (sortBy.value === "date") {
          const dateA = new Date(
            a.date || a.upload_date || a.create_date || 0,
          ).getTime();
          const dateB = new Date(
            b.date || b.upload_date || b.create_date || 0,
          ).getTime();
          return sortAsc.value ? dateB - dateA : dateA - dateB;
        } else if (sortBy.value === "size") {
          const sizeA = a.size || 0;
          const sizeB = b.size || 0;
          return sortAsc.value ? sizeB - sizeA : sizeA - sizeB;
        }
        return 0;
      });
    };

    const activeFolderFiles = computed(() => {
      if (!activeFolder.value || !activeFolder.value.files) return [];
      let items = [...activeFolder.value.files];
      if (searchQuery.value) {
        const query = searchQuery.value.toLowerCase();
        items = items.filter((f) => {
          const name = (f.original_name || f.name || "").toLowerCase();
          const code = (f.code || "").toLowerCase();
          return name.includes(query) || code.includes(query);
        });
      }
      return sortItems(items);
    });

    const filteredRootItems = computed(() => {
      let items = [...files.value];

      if (activeTypeFilter.value === "folders") {
        items = items.filter((item) => item.type === "group");
      } else if (activeTypeFilter.value === "files") {
        items = items.filter((item) => item.type !== "group");
      }

      if (searchQuery.value) {
        const query = searchQuery.value.toLowerCase();
        const matched = [];
        files.value.forEach((item) => {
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

      return sortItems(items);
    });

    const getAllItems = () => {
      const items = [];
      files.value.forEach((item) => {
        items.push(item);
        if (item.type === "group" && item.files) {
          item.files.forEach((file) => {
            items.push(file);
          });
        }
      });
      return items;
    };

    const isAllSelected = computed(() => {
      const allItems = getAllItems();
      return (
        allItems.length > 0 &&
        allItems.every((item) => selectedItems.value.has(item.code))
      );
    });

    // Navigation and selection handlers
    const handleClose = () => {
      if (router) {
        router.push("/");
      } else {
        window.location.href = "/";
      }
    };

    const resetToRoot = () => {
      activeFolder.value = null;
      if (filteredRootItems.value.length > 0) {
        selectedItem.value = filteredRootItems.value[0];
      }
    };

    const closeActiveFolder = () => {
      activeFolder.value = null;
    };

    const handleRootItemClick = (item) => {
      if (item.type === "group") {
        activeFolder.value = item;
        selectedItem.value = item;
      } else {
        activeFolder.value = null;
        selectedItem.value = item;
      }
    };

    const handleFolderFileClick = (file) => {
      selectedItem.value = file;
    };

    const toggleSortOrder = () => {
      if (sortBy.value === "name") {
        sortBy.value = "date";
      } else if (sortBy.value === "date") {
        sortBy.value = "size";
      } else {
        sortBy.value = "name";
      }
    };

    const toggleItemSelection = (code) => {
      const newSet = new Set(selectedItems.value);
      if (newSet.has(code)) {
        newSet.delete(code);
      } else {
        newSet.add(code);
      }
      selectedItems.value = newSet;
    };

    const toggleSelectAll = () => {
      const allItems = getAllItems();
      if (isAllSelected.value) {
        selectedItems.value = new Set();
      } else {
        const newSet = new Set();
        allItems.forEach((item) => {
          newSet.add(item.code);
        });
        selectedItems.value = newSet;
      }
    };

    const clearSelection = () => {
      selectedItems.value = new Set();
    };

    // Text preview loader
    const loadTextPreview = async (code) => {
      textContent.value = "";
      textLoading.value = true;
      try {
        const res = await fetch(`/files/${code}?preview=true`);
        if (res.ok) {
          const text = await res.text();
          textContent.value =
            text.length > 40000
              ? text.slice(0, 40000) + "\n\n... [Content truncated for preview]"
              : text;
        } else {
          textContent.value = "Preview unavailable for this file.";
        }
      } catch (err) {
        textContent.value = "Failed to load preview.";
      } finally {
        textLoading.value = false;
      }
    };

    watch(selectedItem, (item) => {
      if (item && item.type !== "group" && getPreviewType(item) === "text") {
        loadTextPreview(item.code);
      } else {
        textContent.value = "";
      }
    });

    const showQR = (code, name) => {
      qrUrl.value = `${window.location.origin}/files/${code}`;
      qrLabel.value = name || code;
      showQrModal.value = true;
    };

    // Deletion
    const handleDelete = async (code) => {
      try {
        const item = getAllItems().find((f) => f.code === code);

        if (item?.type === "group") {
          const action = await confirmDeleteGroup(item.name);
          const deleteSubItems = action === "secondary";
          const result = await deleteFileFunc(
            code,
            sessionToken.value,
            deleteSubItems,
          );
          if (result.success) {
            if (activeFolder.value && activeFolder.value.code === code) {
              activeFolder.value = null;
            }
            if (selectedItem.value && selectedItem.value.code === code) {
              selectedItem.value = null;
            }
            showNotification("Group deleted successfully!", "ok");
          } else {
            showNotification(result.error || "Delete failed!", "error");
          }
        } else {
          await confirmDelete("this file");
          const result = await deleteFileFunc(code, sessionToken.value, false);
          if (result.success) {
            if (selectedItem.value && selectedItem.value.code === code) {
              selectedItem.value = null;
            }
            showNotification("File deleted successfully!", "ok");
          } else {
            showNotification(result.error || "Delete failed!", "error");
          }
        }
      } catch {
        // User cancelled deletion
      }
    };

    const downloadSelected = async () => {
      const selectedCodes = Array.from(selectedItems.value);
      for (const code of selectedCodes) {
        const link = document.createElement("a");
        link.href = "/files/" + code;
        link.style.display = "none";
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        await new Promise((resolve) => setTimeout(resolve, 100));
      }
      clearSelection();
    };

    const deleteSelected = async () => {
      try {
        const selectedCodes = Array.from(selectedItems.value);
        const count = selectedCodes.length;
        await confirmDelete(`${count} selected item${count !== 1 ? "s" : ""}`);

        for (const code of selectedCodes) {
          await deleteFileFunc(code, sessionToken.value, true);
        }
        clearSelection();
        selectedItem.value = null;
        showNotification(`${count} items deleted successfully!`, "ok");
      } catch {
        // User cancelled
      }
    };

    const confirmCreateGroup = async (groupName) => {
      if (selectedItems.value.size === 0) return;

      isCreatingGroup.value = true;
      try {
        const fileIds = Array.from(selectedItems.value).filter((code) => {
          const item = getAllItems().find((i) => i.code === code);
          return item && item.type !== "group";
        });

        if (fileIds.length === 0) {
          await confirm("Please select files (not folders) to create a group.");
          isCreatingGroup.value = false;
          return;
        }

        const response = await fetch("/create-group-from-files", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: sessionToken.value,
          },
          body: JSON.stringify({
            fileIds,
            groupName,
          }),
        });

        if (response.ok) {
          showGroupModal.value = false;
          clearSelection();
          await updateFilesDisplay(sessionToken.value);
          showNotification("Group created successfully!", "ok");
        } else {
          const error = await response.json();
          await confirm(error.error || "Failed to create group");
        }
      } catch (err) {
        console.error("Create group error:", err);
        await confirm("Network error while creating group");
      } finally {
        isCreatingGroup.value = false;
      }
    };

    // Upload handlers
    const handleFileUpload = async (
      filesList,
      token,
      isGroupUpload = false,
      groupName = "",
      onProgress,
      resolve,
      reject,
    ) => {
      try {
        const result = await upload(
          filesList,
          token,
          isGroupUpload,
          groupName,
          onProgress,
        );
        if (result.success) {
          await updateQuotaDisplay(token);
          await updateFilesDisplay(token);

          const fileCount = filesList.length;
          let successMessage = "File uploaded successfully!";
          if (fileCount > 1) {
            if (isGroupUpload) {
              successMessage = `${fileCount} files uploaded as group successfully!`;
            } else {
              successMessage = `${fileCount} files uploaded successfully!`;
            }
          }
          showNotification(successMessage, "ok");
        } else {
          showNotification(result.error || "Upload failed!", "error");
        }
        resolve(result);
      } catch (error) {
        let errorMessage = error.error || "Upload failed!";
        let notificationType = "error";
        if (error.errorType === "quota_exceeded") {
          errorMessage += " Consider deleting old files to free up space.";
        } else if (error.errorType === "auth_error") {
          errorMessage += " Please log in again.";
        } else if (
          error.errorType === "network_error" ||
          error.errorType === "timeout"
        ) {
          errorMessage += " Check your internet connection and try again.";
        }
        showNotification(errorMessage, notificationType);
        reject(error);
      }
    };

    const handleUploadSuccess = async () => {
      await updateFilesDisplay(sessionToken.value);
      await updateQuotaDisplay(sessionToken.value);
    };

    // Drag and drop handlers
    const isFileDrag = (event) => {
      if (!event.dataTransfer || !event.dataTransfer.types) return false;
      return (
        Array.from(event.dataTransfer.types).includes("Files") ||
        event.dataTransfer.types.includes("application/x-moz-file")
      );
    };

    const handleGlobalDragEnter = (event) => {
      if (showUploadModal.value) return;
      if (!isFileDrag(event)) return;
      event.preventDefault();
      dragCounter++;
      isDragActive.value = true;
    };

    const handleGlobalDragOver = (event) => {
      if (showUploadModal.value) return;
      if (!isFileDrag(event)) return;
      event.preventDefault();
      if (event.dataTransfer) {
        event.dataTransfer.dropEffect = "copy";
      }
    };

    const handleGlobalDragLeave = (event) => {
      if (!isFileDrag(event)) return;
      if (showUploadModal.value) {
        dragCounter = 0;
        isDragActive.value = false;
        return;
      }
      event.preventDefault();
      dragCounter--;
      if (
        dragCounter <= 0 ||
        event.clientX <= 0 ||
        event.clientY <= 0 ||
        event.clientX >= window.innerWidth ||
        event.clientY >= window.innerHeight
      ) {
        dragCounter = 0;
        isDragActive.value = false;
      }
    };

    const handleGlobalDrop = async (event) => {
      if (!isFileDrag(event)) return;
      dragCounter = 0;
      isDragActive.value = false;

      if (showUploadModal.value) return;

      event.preventDefault();
      const { files: droppedFiles, folderName } =
        await extractFilesFromDataTransfer(event.dataTransfer);
      if (!droppedFiles || droppedFiles.length === 0) return;

      showGroupModal.value = false;
      showQrModal.value = false;
      showUploadModal.value = true;
      await nextTick();
      if (uploadModalRef.value) {
        uploadModalRef.value.handleFiles(droppedFiles, folderName);
      }
    };

    const handleGlobalPaste = async (event) => {
      if (showUploadModal.value) return;
      const target = event.target;
      const isInput =
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable);
      if (isInput) return;

      const pastedFiles = extractFilesFromClipboard(event.clipboardData);
      if (!pastedFiles || pastedFiles.length === 0) return;

      event.preventDefault();
      showGroupModal.value = false;
      showQrModal.value = false;
      showUploadModal.value = true;
      await nextTick();
      if (uploadModalRef.value) {
        uploadModalRef.value.handleFiles(pastedFiles);
      }
    };

    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        if (isDragActive.value) {
          dragCounter = 0;
          isDragActive.value = false;
        } else if (showGroupModal.value) {
          showGroupModal.value = false;
        } else if (showQrModal.value) {
          showQrModal.value = false;
        } else if (showUploadModal.value) {
          showUploadModal.value = false;
        } else {
          handleClose();
        }
      }
    };

    onMounted(async () => {
      window.addEventListener("dragenter", handleGlobalDragEnter);
      window.addEventListener("dragover", handleGlobalDragOver);
      window.addEventListener("dragleave", handleGlobalDragLeave);
      window.addEventListener("drop", handleGlobalDrop);
      window.addEventListener("keydown", handleKeyDown);
      window.addEventListener("paste", handleGlobalPaste);

      await verifyAccessToken();
      if (!isAuthenticated.value) {
        showNotification("Please log in to view your files", "error");
        handleClose();
        return;
      }

      await updateQuotaDisplay(sessionToken.value);
      await updateFilesDisplay(sessionToken.value);

      if (!selectedItem.value && filteredRootItems.value.length > 0) {
        handleRootItemClick(filteredRootItems.value[0]);
      }
    });

    onUnmounted(() => {
      window.removeEventListener("dragenter", handleGlobalDragEnter);
      window.removeEventListener("dragover", handleGlobalDragOver);
      window.removeEventListener("dragleave", handleGlobalDragLeave);
      window.removeEventListener("drop", handleGlobalDrop);
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("paste", handleGlobalPaste);
    });

    return {
      sessionToken,
      searchQuery,
      activeTypeFilter,
      sortBy,
      sortAsc,
      activeFolder,
      selectedItem,
      selectedItems,
      showGroupModal,
      isCreatingGroup,
      showQrModal,
      qrUrl,
      qrLabel,
      textContent,
      textLoading,
      showUploadModal,
      isDragActive,
      uploadModalRef,
      folderCount,
      totalFileCount,
      totalFilesSize,
      activeFolderFiles,
      filteredRootItems,
      isAllSelected,
      handleClose,
      resetToRoot,
      closeActiveFolder,
      handleRootItemClick,
      handleFolderFileClick,
      toggleSortOrder,
      toggleItemSelection,
      toggleSelectAll,
      clearSelection,
      showQR,
      handleDelete,
      downloadFile: download,
      downloadGroup: downloadGroupFunc,
      downloadSelected,
      deleteSelected,
      confirmCreateGroup,
      handleFileUpload,
      handleUploadSuccess,
    };
  },
};
</script>
