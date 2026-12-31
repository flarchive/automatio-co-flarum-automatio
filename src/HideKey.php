<?php

namespace Automatio\Flarum;

use Flarum\Settings\Event\Deserializing;
use Flarum\Settings\Event\Saving;

/**
 * Keeps the API key on the server: the admin page gets dots, and dots that come back change nothing.
 */
class HideKey
{
    public const SETTING = 'automatio.key';
    private const DOTS = '••••••••';

    public function show(Deserializing $event): void
    {
        if (! empty($event->settings[self::SETTING])) {
            $event->settings[self::SETTING] = self::DOTS;
        }
    }

    public function save(Saving $event): void
    {
        if (! isset($event->settings[self::SETTING])) {
            return;
        }
        $key = trim((string) $event->settings[self::SETTING]);
        if ($key === self::DOTS) {
            unset($event->settings[self::SETTING]);
        } else {
            $event->settings[self::SETTING] = $key;
        }
    }
}
