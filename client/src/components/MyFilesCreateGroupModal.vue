<template>
  <div
    v-if="visible"
    class="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm animate-fade-in"
    @click.self="$emit('close')"
  >
    <div class="bg-[#1f1f1f] border border-[#444] rounded-2xl p-6 w-[420px] max-w-[90vw] shadow-2xl animate-scale-in">
      <div class="flex items-center gap-2 mb-3">
        <span class="material-icons-outlined text-primary-button text-2xl">create_new_folder</span>
        <h3 class="text-lg font-bold text-white">Create Group</h3>
      </div>

      <p class="text-gray-400 mb-4 text-sm">
        Grouping {{ selectedCount }} selected file{{ selectedCount !== 1 ? 's' : '' }} into a new folder.
      </p>

      <input
        v-model="groupName"
        type="text"
        placeholder="Folder name..."
        class="w-full px-4 py-2.5 bg-black/50 border border-[#555] rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-primary-button text-sm transition-colors mb-5"
        @keyup.enter="handleConfirm"
        ref="groupNameInput"
      />

      <div class="flex gap-3">
        <button
          @click="handleConfirm"
          class="flex-1 bg-primary-button text-black py-2.5 rounded-lg text-sm font-medium hover:opacity-80 transition-opacity cursor-pointer"
          :disabled="!groupName.trim() || isCreating"
        >
          <span v-if="isCreating" class="flex items-center justify-center gap-2">
            <span class="material-icons-outlined text-sm animate-spin">refresh</span>
            Creating...
          </span>
          <span v-else>Create Group</span>
        </button>
        <button
          @click="$emit('close')"
          class="flex-1 bg-gray-700 text-white py-2.5 rounded-lg text-sm font-medium hover:opacity-80 transition-opacity cursor-pointer"
          :disabled="isCreating"
        >
          Cancel
        </button>
      </div>
    </div>
  </div>
</template>

<script>
export default {
  name: "MyFilesCreateGroupModal",
  props: {
    visible: {
      type: Boolean,
      default: false,
    },
    selectedCount: {
      type: Number,
      default: 0,
    },
    isCreating: {
      type: Boolean,
      default: false,
    },
  },
  emits: ["close", "confirm"],
  data() {
    return {
      groupName: "",
    };
  },
  watch: {
    visible(val) {
      if (val) {
        this.groupName = "";
        this.$nextTick(() => {
          this.$refs.groupNameInput?.focus();
        });
      }
    },
  },
  methods: {
    handleConfirm() {
      if (!this.groupName.trim() || this.isCreating) return;
      this.$emit("confirm", this.groupName.trim());
    },
  },
};
</script>
