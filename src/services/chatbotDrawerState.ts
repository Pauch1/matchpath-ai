import { reactive } from 'vue';

export const chatbotDrawerState = reactive({
  open: false,
  selectedAppId: ''
});

export function openChatbotDrawer(applicationId?: string): void {
  if (applicationId) chatbotDrawerState.selectedAppId = applicationId;
  chatbotDrawerState.open = true;
}

export function closeChatbotDrawer(): void {
  chatbotDrawerState.open = false;
}

export function toggleChatbotDrawer(): void {
  chatbotDrawerState.open = !chatbotDrawerState.open;
}
