<template>
  <div
    class="px-6 py-2.5 bg-primary-button/20 border-b border-primary-button/30 flex items-center justify-between z-10 animate-fade-in"
  >
    <div class="flex items-center gap-3">
      <span class="text-sm font-semibold text-white">
        {{ selectedCount }} item{{ selectedCount !== 1 ? 's' : '' }} selected
      </span>
      <button
        @click="$emit('clear-selection')"
        class="text-xs text-gray-400 hover:text-white transition-colors underline cursor-pointer"
      >
        Clear selection
      </button>
    </div>

    <div class="flex items-center gap-2">
      <button
        @click="$emit('create-group')"
        class="bg-primary-button text-black px-3 py-1.5 rounded-lg text-xs font-medium hover:opacity-80 transition-opacity flex items-center gap-1 cursor-pointer"
      >
        <span class="material-icons-outlined text-sm">create_new_folder</span>
        Create Group
      </button>
      <button
        @click="$emit('download-selected')"
        class="bg-secondary-button text-black px-3 py-1.5 rounded-lg text-xs font-medium hover:opacity-80 transition-opacity flex items-center gap-1 cursor-pointer"
      >
        <span class="material-icons-outlined text-sm">download</span>
        Download
      </button>
      <button
        @click="$emit('delete-selected')"
        class="bg-error text-black px-3 py-1.5 rounded-lg text-xs font-medium hover:opacity-80 transition-opacity flex items-center gap-1 cursor-pointer"
      >
        <span class="material-icons-outlined text-sm">delete</span>
        Delete
      </button>
    </div>
  </div>
</template>

<script>
export default {
  name: "MyFilesBatchBar",
  props: {
    selectedCount: {
      type: Number,
      required: true,
    },
  },
  emits: ["clear-selection", "create-group", "download-selected", "delete-selected"],
};
</script>
