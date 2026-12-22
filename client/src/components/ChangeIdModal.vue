<template>
  <div
    v-if="visible"
    class="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 animate-fade-in"
    @click="$emit('close')"
  >
    <div
      class="bg-gray-900 border border-[#444] rounded-xl p-6 w-full max-w-md mx-4 animate-scale-in"
      @click.stop
    >
      <h3 class="text-xl font-semibold text-white mb-4">
        {{ modalTitle }}
      </h3>
      
      <div class="space-y-4">
        <div>
          <label class="block text-sm font-medium text-gray-300 mb-1">
            Current ID
          </label>
          <div class="px-3 py-2 bg-black/50 border border-[#333] rounded-lg text-gray-400 font-mono text-sm">
            {{ effectiveCurrentId }}
          </div>
        </div>

        <div>
          <label class="block text-sm font-medium text-gray-300 mb-2">
            New {{ effectiveItemType }} ID
          </label>
          <input
            ref="inputRef"
            v-model="newIdInput"
            type="text"
            maxlength="6"
            class="w-full px-3 py-2 bg-black/30 border border-[#444] rounded-lg text-white font-mono focus:border-primary-button focus:outline-none"
            placeholder="Enter 6-character alphanumeric ID"
            @keyup.enter="handleSave"
          />
          <p class="text-xs text-gray-400 mt-1">
            Must be exactly 6 alphanumeric characters (a-z, A-Z, 0-9).
          </p>
          <p class="text-xs text-yellow-500/80 mt-1">
            {{ warningMessage }}
          </p>
        </div>
      </div>

      <div class="flex justify-end gap-3 mt-6">
        <button
          type="button"
          @click="$emit('close')"
          class="px-4 py-2 bg-gray-700 text-white rounded-lg hover:bg-gray-600 transition-colors"
        >
          Cancel
        </button>
        <button
          type="button"
          @click="handleSave"
          :disabled="!newIdInput || newIdInput.length !== 6 || loading"
          class="px-4 py-2 bg-primary-button text-black rounded-lg hover:scale-105 transition-transform disabled:opacity-50 disabled:cursor-not-allowed font-medium"
        >
          <span v-if="loading" class="material-icons-outlined animate-spin text-sm">
            hourglass_empty
          </span>
          <span v-else>Save Changes</span>
        </button>
      </div>
    </div>
  </div>
</template>

<script>
import { useNotification } from "../composables/useNotification.js";

export default {
  name: "ChangeIdModal",
  props: {
    visible: {
      type: Boolean,
      default: false,
    },
    item: {
      type: Object,
      default: null,
    },
    currentId: {
      type: String,
      default: "",
    },
    itemType: {
      type: String,
      default: "",
    },
    title: {
      type: String,
      default: "",
    },
    warning: {
      type: String,
      default: "",
    },
    loading: {
      type: Boolean,
      default: false,
    },
  },
  emits: ["close", "save", "confirm"],
  setup() {
    const { showNotification } = useNotification();
    return { showNotification };
  },
  data() {
    return {
      newIdInput: "",
    };
  },
  computed: {
    effectiveCurrentId() {
      if (this.currentId) return this.currentId;
      if (this.item) return this.item.code || this.item.id || "";
      return "";
    },
    effectiveItemType() {
      if (this.itemType) return this.itemType;
      if (this.item?.type === "group") return "Group";
      if (this.item?.type === "file") return "File";
      return "Item";
    },
    modalTitle() {
      return this.title || `Change ${this.effectiveItemType} ID`;
    },
    warningMessage() {
      if (this.warning) return this.warning;
      if (this.effectiveItemType.toLowerCase() === "link") {
        return "Warning: Changing the ID will change the shareable short URL.";
      }
      return "Warning: Changing the ID will change the shareable URL and download link.";
    },
  },
  watch: {
    visible(val) {
      if (val) {
        this.newIdInput = this.effectiveCurrentId || "";
        this.$nextTick(() => {
          this.$refs.inputRef?.focus();
          this.$refs.inputRef?.select();
        });
      }
    },
    effectiveCurrentId(val) {
      if (this.visible) {
        this.newIdInput = val || "";
      }
    },
  },
  methods: {
    handleSave() {
      const trimmed = (this.newIdInput || "").trim();
      if (!trimmed || trimmed.length !== 6) {
        this.showNotification("ID must be exactly 6 alphanumeric characters", "error");
        return;
      }
      if (!/^[a-zA-Z0-9]{6}$/.test(trimmed)) {
        this.showNotification("ID can only contain letters and numbers", "error");
        return;
      }

      if (trimmed === this.effectiveCurrentId) {
        this.$emit("close");
        return;
      }

      this.$emit("save", trimmed);
      this.$emit("confirm", trimmed);
    },
  },
};
</script>

<style scoped>
.animate-scale-in {
  animation: scaleIn 0.2s ease-out;
}

@keyframes scaleIn {
  from {
    opacity: 0;
    transform: scale(0.95);
  }
  to {
    opacity: 1;
    transform: scale(1);
  }
}
</style>
