<?php

namespace Automatio\Flarum;

use Automatio\Client;
use Automatio\Desk;
use Flarum\Http\RequestUtil;
use Flarum\Settings\SettingsRepositoryInterface;
use Laminas\Diactoros\Response\JsonResponse;
use Psr\Http\Message\ResponseInterface;
use Psr\Http\Message\ServerRequestInterface;
use Psr\Http\Server\RequestHandlerInterface;

/**
 * Answers the research panel. Flarum has checked the CSRF token of the session before.
 */
class DeskController implements RequestHandlerInterface
{
    public const PERMISSION = 'automatio.research';

    public function __construct(private readonly SettingsRepositoryInterface $settings)
    {
    }

    public function handle(ServerRequestInterface $request): ResponseInterface
    {
        $actor = RequestUtil::getActor($request);
        $actor->assertRegistered();
        $actor->assertCan(self::PERMISSION);

        $key = (string) (getenv('AUTOMATIO_API_KEY') ?: $this->settings->get(HideKey::SETTING));
        if ($key === '') {
            return new JsonResponse(['ok' => false, 'again' => false, 'message' => 'No API key is set. An administrator adds it in the settings of the extension.']);
        }

        $desk = new Desk(new Client($key, null, 'flarum'), $key, (string) $actor->id);

        return new JsonResponse($desk->handle((array) $request->getParsedBody()), 200, ['Cache-Control' => 'no-store']);
    }
}
