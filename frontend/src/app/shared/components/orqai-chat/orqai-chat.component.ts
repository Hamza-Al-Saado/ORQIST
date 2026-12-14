import { CommonModule } from '@angular/common';
import { Component, DestroyRef, ElementRef, EventEmitter, Output, ViewChild, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { finalize } from 'rxjs';

import { AiAssistantService } from '../../../features/ai-assistant/services/ai-assistant.service';
import { IconComponent } from '../../ui/icon/icon.component';

interface ChatMessage { role: 'user' | 'assistant'; content: string; }

@Component({
  selector: 'app-orqai-chat',
  standalone: true,
  imports: [CommonModule, IconComponent],
  templateUrl: './orqai-chat.component.html',
  styleUrl: './orqai-chat.component.scss'
})
export class OrqaiChatComponent {
  private readonly ai = inject(AiAssistantService);
  private readonly destroyRef = inject(DestroyRef);
  @ViewChild('messageInput') messageInput?: ElementRef<HTMLTextAreaElement>;
  @Output() openChange = new EventEmitter<boolean>();

  isOpen = false;
  isLoading = false;
  message = '';
  errorMessage = '';
  messages: ChatMessage[] = [{ role: 'assistant', content: 'Hi, I’m ORQIST. How can I help you plan or improve your work today?' }];

  toggle(): void {
    this.isOpen = !this.isOpen;
    this.openChange.emit(this.isOpen);
    if (this.isOpen) setTimeout(() => this.messageInput?.nativeElement.focus());
  }

  send(): void {
    const question = this.message.trim();
    if (!question || this.isLoading) return;
    this.messages = [...this.messages, { role: 'user', content: question }];
    this.message = ''; this.errorMessage = ''; this.isLoading = true;

    const history = this.messages.slice(-8).map(item => `${item.role === 'user' ? 'User' : 'ORQIST'}: ${item.content}`).join('\n');
    const prompt = `Continue this ORQIST assistant conversation naturally. Be concise, practical, and ask for clarification only when necessary. Do not mention this transcript instruction.\n\nConversation:\n${history}\nORQIST:`;
    this.ai.chat(prompt).pipe(
      finalize(() => this.isLoading = false), takeUntilDestroyed(this.destroyRef)
    ).subscribe({
      next: response => { this.messages = [...this.messages, { role: 'assistant', content: response.answer }]; this.scrollToEnd(); },
      error: error => this.errorMessage = error.message || 'ORQIST is unavailable right now.'
    });
    this.scrollToEnd();
  }

  onKeydown(event: KeyboardEvent): void {
    if (event.key === 'Enter' && !event.shiftKey) { event.preventDefault(); this.send(); }
  }

  clear(): void {
    this.messages = [{ role: 'assistant', content: 'Conversation cleared. What would you like to work on?' }];
    this.errorMessage = '';
  }

  trackMessage(index: number): number { return index; }
  private scrollToEnd(): void { setTimeout(() => document.querySelector('.orqai-messages')?.scrollTo({ top: 999999, behavior: 'smooth' })); }
}
