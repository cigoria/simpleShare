import { ref, computed } from "vue";
import { useAdmin } from "./useAdmin.js";
import { useNotification } from "./useNotification.js";

export function useChangeId(options = {}) {
  const { updateFileId, updateGroupId, updateLinkId } = useAdmin();
  const { showNotification } = useNotification();

  const showChangeIdModal = ref(false);
  const changeIdLoading = ref(false);
  const currentChangingItem = ref(null);

  const currentId = computed(() => {
    if (!currentChangingItem.value) return "";
    return currentChangingItem.value.code || currentChangingItem.value.id || "";
  });

  const currentItemType = computed(() => {
    if (!currentChangingItem.value) return options.defaultType || "Item";
    if (currentChangingItem.value.type === "group") return "Group";
    if (currentChangingItem.value.type === "file") return "File";
    if (options.defaultType) {
      return (
        options.defaultType.charAt(0).toUpperCase() +
        options.defaultType.slice(1)
      );
    }
    return "Link";
  });

  const openChangeIdModal = (item) => {
    currentChangingItem.value = item;
    showChangeIdModal.value = true;
  };

  const closeChangeIdModal = () => {
    showChangeIdModal.value = false;
    currentChangingItem.value = null;
  };

  const handleChangeId = async (newId) => {
    if (!newId || newId.length !== 6) {
      showNotification("ID must be exactly 6 alphanumeric characters", "error");
      return;
    }
    if (!/^[a-zA-Z0-9]{6}$/.test(newId)) {
      showNotification("ID can only contain letters and numbers", "error");
      return;
    }

    const currentCode = currentId.value;
    if (newId === currentCode) {
      closeChangeIdModal();
      return;
    }

    changeIdLoading.value = true;
    try {
      const token =
        typeof options.getToken === "function"
          ? options.getToken()
          : options.token;
      let result;

      if (options.onUpdate) {
        result = await options.onUpdate(currentChangingItem.value, newId);
      } else {
        const itemType = (
          currentChangingItem.value.type ||
          options.defaultType ||
          "link"
        ).toLowerCase();

        if (itemType === "group") {
          result = await updateGroupId(token, currentCode, newId);
        } else if (itemType === "file") {
          result = await updateFileId(token, currentCode, newId);
        } else {
          result = await updateLinkId(token, currentCode, newId);
        }
      }

      if (result && result.success) {
        showNotification(
          `${currentItemType.value} ID updated successfully!`,
          "ok"
        );
        closeChangeIdModal();
        if (options.onSuccess) {
          await options.onSuccess(currentChangingItem.value, newId);
        }
      } else {
        showNotification(
          "Failed to update ID: " + (result?.error || "Unknown error"),
          "error"
        );
      }
    } catch (error) {
      showNotification("Failed to change ID: " + error.message, "error");
    } finally {
      changeIdLoading.value = false;
    }
  };

  return {
    showChangeIdModal,
    changeIdLoading,
    currentChangingItem,
    currentId,
    currentItemType,
    openChangeIdModal,
    closeChangeIdModal,
    handleChangeId,
  };
}
