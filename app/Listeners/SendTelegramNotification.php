<?php

namespace App\Listeners;

use App\Events\AppointmentCreated;
use App\Events\GiftRequestCreated;
use App\Models\Appointment;
use App\Models\TelegramSubscriber;
use App\Services\TelegramService;
use Carbon\Carbon;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;

class SendTelegramNotification implements ShouldQueue
{
    protected TelegramService $telegramService;

    /**
     * Create the event listener.
     */
    public function __construct(TelegramService $telegramService)
    {
        $this->telegramService = $telegramService;
    }

    /**
     * Handle the event.
     */
    public function handle(object $event): void
    {
        if ($event instanceof AppointmentCreated) {
            $this->handleAppointmentCreated($event);
        } elseif ($event instanceof GiftRequestCreated) {
            $this->handleGiftRequestCreated($event);
        }
    }

    protected function handleAppointmentCreated(AppointmentCreated $event): void
    {
        $this->broadcast($this->buildAppointmentMessage($event->appointment), 'appointment');
    }

    protected function handleGiftRequestCreated(GiftRequestCreated $event): void
    {
        $giftRequest = $event->giftRequest;

        $message = "🎁 <b>New Gift Request</b>\n\n"
            . '👤 <b>Sender:</b> ' . $this->esc($giftRequest->name) . ' (' . $this->esc($giftRequest->phone) . ")\n"
            . '🎯 <b>Receiver:</b> ' . $this->esc($giftRequest->recipient_name) . ' (' . $this->esc($giftRequest->recipient_phone) . ")\n\n"
            . "📝 <b>Preferences</b>\n"
            . '<blockquote>' . $this->esc($giftRequest->preferences ?: 'No preferences provided.') . '</blockquote>';

        $this->broadcast($message, 'gift request');
    }

    /**
     * Build the appointment notification body.
     *
     * Uses Telegram's HTML parse mode so the customer's own words can be
     * embedded in a <blockquote> without any character breaking the message.
     */
    protected function buildAppointmentMessage(Appointment $appointment): string
    {
        $when = $appointment->date
            ? $appointment->date->format('D, M j, Y')
            : 'Date not set';

        $lines = [
            '📅 <b>New Appointment Request</b>',
            '',
            '👤 <b>Name:</b> ' . $this->esc($appointment->name),
            '📞 <b>Phone:</b> ' . $this->esc($appointment->phone),
            '📧 <b>Email:</b> ' . $this->esc($appointment->email ?: 'N/A'),
            '🏢 <b>Service:</b> ' . $this->esc($this->serviceLabel($appointment->service)),
            '⏰ <b>When:</b> ' . $this->esc($when . ' at ' . $this->formatTime($appointment->time)),
            '',
            '📝 <b>Request notes</b>',
        ];

        $notes = trim((string) $appointment->message);

        if ($notes !== '') {
            // Telegram caps a message at 4096 chars - keep room for the rest.
            $lines[] = '<blockquote>' . $this->esc(Str::limit($notes, 1000, '...')) . '</blockquote>';
        } else {
            $lines[] = '<i>No notes provided.</i>';
        }

        $lines[] = '';
        $lines[] = '🆔 <b>Ref:</b> #' . $appointment->id;

        return implode("\n", $lines);
    }

    /**
     * Escape only what Telegram's HTML parser requires (&, <, >).
     *
     * ENT_NOQUOTES keeps apostrophes and quotes literal, so a customer note
     * reads naturally in chat instead of showing &#039;.
     */
    protected function esc(?string $value): string
    {
        return htmlspecialchars((string) $value, ENT_NOQUOTES | ENT_SUBSTITUTE, 'UTF-8');
    }

    /**
     * Turn "14:30" / "14:30:00" into "2:30 PM".
     */
    protected function formatTime(?string $time): string
    {
        if (blank($time)) {
            return 'Time not set';
        }

        try {
            return Carbon::parse($time)->format('g:i A');
        } catch (\Throwable $e) {
            return $time;
        }
    }

    /**
     * Map a service slug to something readable in chat.
     */
    protected function serviceLabel(?string $service): string
    {
        if (blank($service)) {
            return 'Appointment';
        }

        return match ($service) {
            // admin form values
            'consultation' => 'Consultation',
            'fitting' => 'Fitting Session',
            'pickup' => 'Order Pickup',
            // storefront booking form values (ContactPage.jsx)
            'sartorial' => 'Sartorial Consultation',
            'groom' => 'Groom Consultation',
            'office' => 'Office Consultation',
            'accessories' => 'Accessories',
            default => Str::headline($service),
        };
    }

    /**
     * Fan the message out to every active subscriber.
     */
    protected function broadcast(string $message, string $label): void
    {
        try {
            $subscribers = TelegramSubscriber::where('is_active', true)->get();

            foreach ($subscribers as $subscriber) {
                $this->telegramService->sendMessage($subscriber->chat_id, $message, 'HTML');
            }

            if ($subscribers->isEmpty()) {
                Log::info("SendTelegramNotification: No active telegram subscribers found for {$label}.");
            }
        } catch (\Throwable $e) {
            Log::error("SendTelegramNotification Error ({$label}): " . $e->getMessage());
        }
    }
}
