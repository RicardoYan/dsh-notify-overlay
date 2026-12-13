(() => {
const NS = 'dsh-notify-overlay';
const PENDING = '/api/notify-overlay/pending';
const ACK = '/api/notify-overlay/ack';
const THEME = '/api/notify-overlay/theme';
const ACTIVE = '/api/notify-overlay/active';
/** Diagnostic channel: what the click-to-jump path actually did. */
const JUMP = '/api/notify-overlay/jump';
/** How often the pending navigation is polled; bounds the click-to-jump delay. */
const POLL_MS = 800;
/** How often the on-screen conversation is sampled. */
const ACTIVE_POLL_MS = 1000;
/**
 * Where the settings panel lives.
 *
 * `plugins.bundle.config` is a **keyed** slot owned by the Plugins page
 * (`dsh-client-ui-plugin-manager`), rendered on a bundle's card between its
 * description and its rows. It is empty unless a client half registers into it:
 * a Host `Config` schema alone produces no UI, because nothing in the browser
 * consumes the `autoGenerate` descriptor `dsh-settings` computes.
 */
const SETTINGS_SLOT = 'plugins.bundle.config';
/** Config key the form model is bound to: the profile entry id from the patch. */
const CONFIG_NS = 'notify-overlay';
/**
 * Panel copy, registered through the locale service.
 *
 * `ctx.locale.bind(NS)` resolves a key against the active language with the
 * shared fallback chain. Reading a preference field directly is not part of the
 * service's surface — guessing at one left the panel permanently in Chinese.
 */
const ZH = {
    nav: '通知浮窗',
    groupDelivery: '通知方式',
    groupEvents: '提醒类型',
    groupLook: '显示与声音',
    groupQuiet: '免打扰',
    intro: '控制哪些提醒会出现在屏幕右下角。审批、提问和出错会一直留着，直到你处理完。',
    fieldOverlay: '用浮窗提醒',
    hintOverlay: '关闭后改用系统通知。系统通知只能提醒，点击没有反应。',
    fieldApproval: '审批提醒',
    hintApproval: '需要你授权工具调用时提醒。',
    fieldQuestion: '提问提醒',
    hintQuestion: 'Agent 有问题要问你时提醒。',
    fieldError: '出错提醒',
    hintError: '执行失败时提醒。打开那个对话即视为已处理。',
    fieldTurnDone: '轮次完成',
    hintTurnDone: '一轮回答结束时提醒。',
    fieldSubagent: '子代理完成',
    hintSubagent: '所有子代理都跑完时提醒一次。',
    fieldSessionDone: '会话结束',
    hintSessionDone: '会话被删除时提醒。',
    fieldAutoHide: '卡片停留时长（毫秒）',
    hintAutoHide: '3 秒到 8 秒之间。超时后持久提醒收进小球，其余直接消失。',
    fieldScale: '界面缩放',
    hintScale: '0.6 到 1.8 倍。',
    fieldSound: '提示音',
    hintSound: '有提醒时播放声音。',
    fieldQuiet: '免打扰时段',
    hintQuiet: '开启后，在该时段内不打扰。审批和提问不受影响。',
    fieldQuietStart: '开始时间',
    hintQuietStart: '24 小时制，形如 22:00。',
    fieldQuietEnd: '结束时间',
    fieldHour: '小时',
    fieldMinute: '分钟',
    hintQuietEnd: '24 小时制，形如 08:00。可跨午夜。',
    save: '保存',
    saving: '保存中…',
    saveFailed: '保存失败',
    unavailable: '当前不可编辑',
    readOnly: '只读',
    overridden: '已修改',
    reset: '恢复默认',
    invalid: '格式不对',
};
const EN = {
    nav: 'Notification overlay',
    groupDelivery: 'Delivery',
    groupEvents: 'What to remind you about',
    groupLook: 'Display and sound',
    groupQuiet: 'Quiet hours',
    intro: 'Choose which reminders appear at the bottom right. Approvals, questions, and failures stay until you deal with them.',
    fieldOverlay: 'Use the overlay window',
    hintOverlay: 'Off switches to system notifications. They only remind you — clicking does nothing.',
    fieldApproval: 'Approvals',
    hintApproval: 'When a tool call needs your authorization.',
    fieldQuestion: 'Questions',
    hintQuestion: 'When the agent asks you something.',
    fieldError: 'Failures',
    hintError: 'When a run fails. Opening that conversation counts as handling it.',
    fieldTurnDone: 'Turn complete',
    hintTurnDone: 'When a reply finishes.',
    fieldSubagent: 'Subagent finished',
    hintSubagent: 'Once when every subagent has finished.',
    fieldSessionDone: 'Conversation closed',
    hintSessionDone: 'When a conversation is deleted.',
    fieldAutoHide: 'Card dwell time (ms)',
    hintAutoHide: 'Between 3 and 8 seconds. After it expires, persistent reminders move to the ball and the rest disappear.',
    fieldScale: 'Scale',
    hintScale: '0.6 to 1.8.',
    fieldSound: 'Sound',
    hintSound: 'Play a sound when a reminder arrives.',
    fieldQuiet: 'Quiet hours',
    hintQuiet: 'Silence reminders inside the window. Approvals and questions are never silenced.',
    fieldQuietStart: 'Start',
    hintQuietStart: '24-hour, like 22:00.',
    fieldQuietEnd: 'End',
    fieldHour: 'Hour',
    fieldMinute: 'Minute',
    hintQuietEnd: '24-hour, like 08:00. May cross midnight.',
    save: 'Save',
    saving: 'Saving…',
    saveFailed: 'Could not save',
    unavailable: 'Not editable here',
    readOnly: 'Read-only',
    overridden: 'Changed',
    reset: 'Reset',
    invalid: 'Invalid',
};
// DSH 0.2.2 ships eight UI languages. `ctx.locale.register` takes one dictionary
// per locale id, so the remaining six sit here; a language DSH gains later falls
// back to the built-in English catalog.
const DE = {
    nav: 'Benachrichtigungs-Overlay',
    groupDelivery: 'Zustellung',
    groupEvents: 'Woran erinnert werden soll',
    groupLook: 'Darstellung und Ton',
    groupQuiet: 'Ruhezeiten',
    intro: 'Wählen Sie, welche Erinnerungen unten rechts erscheinen. Genehmigungen, Fragen und Fehler bleiben, bis Sie sie behandeln.',
    fieldOverlay: 'Overlay-Fenster verwenden',
    hintOverlay: 'Aus schaltet auf Systembenachrichtigungen um. Sie erinnern nur — ein Klick bewirkt nichts.',
    fieldApproval: 'Genehmigungen',
    hintApproval: 'Wenn ein Werkzeugaufruf Ihre Freigabe braucht.',
    fieldQuestion: 'Fragen',
    hintQuestion: 'Wenn der Agent Sie etwas fragt.',
    fieldError: 'Fehler',
    hintError: 'Wenn eine Ausführung fehlschlägt. Das Öffnen des Gesprächs gilt als erledigt.',
    fieldTurnDone: 'Runde abgeschlossen',
    hintTurnDone: 'Wenn eine Antwort endet.',
    fieldSubagent: 'Subagent fertig',
    hintSubagent: 'Einmal, wenn alle Subagenten fertig sind.',
    fieldSessionDone: 'Gespräch beendet',
    hintSessionDone: 'Wenn ein Gespräch gelöscht wird.',
    fieldAutoHide: 'Verweildauer der Karte (ms)',
    hintAutoHide: 'Zwischen 3 und 8 Sekunden. Danach wandern dauerhafte Erinnerungen in den Ball, der Rest verschwindet.',
    fieldScale: 'Skalierung',
    hintScale: '0,6 bis 1,8.',
    fieldSound: 'Ton',
    hintSound: 'Ton abspielen, wenn eine Erinnerung eintrifft.',
    fieldQuiet: 'Ruhezeiten',
    hintQuiet: 'Erinnerungen im Zeitfenster stummschalten. Genehmigungen und Fragen nie.',
    fieldQuietStart: 'Beginn',
    hintQuietStart: '24-Stunden-Format, etwa 22:00.',
    fieldQuietEnd: 'Ende',
    fieldHour: 'Stunde',
    fieldMinute: 'Minute',
    hintQuietEnd: '24-Stunden-Format, etwa 08:00. Darf über Mitternacht gehen.',
    save: 'Speichern',
    saving: 'Wird gespeichert…',
    saveFailed: 'Speichern fehlgeschlagen',
    unavailable: 'Hier nicht bearbeitbar',
    readOnly: 'Nur lesen',
    overridden: 'Geändert',
    reset: 'Zurücksetzen',
    invalid: 'Ungültig',
};
const ES = {
    nav: 'Superposición de notificaciones',
    groupDelivery: 'Entrega',
    groupEvents: 'Qué recordar',
    groupLook: 'Visualización y sonido',
    groupQuiet: 'Horas de silencio',
    intro: 'Elige qué recordatorios aparecen abajo a la derecha. Las aprobaciones, las preguntas y los errores permanecen hasta que los atiendas.',
    fieldOverlay: 'Usar la ventana flotante',
    hintOverlay: 'Desactivado pasa a notificaciones del sistema. Solo avisan: hacer clic no hace nada.',
    fieldApproval: 'Aprobaciones',
    hintApproval: 'Cuando una llamada a herramienta necesita tu autorización.',
    fieldQuestion: 'Preguntas',
    hintQuestion: 'Cuando el agente te pregunta algo.',
    fieldError: 'Fallos',
    hintError: 'Cuando falla una ejecución. Abrir esa conversación cuenta como atenderlo.',
    fieldTurnDone: 'Turno completado',
    hintTurnDone: 'Cuando termina una respuesta.',
    fieldSubagent: 'Subagente terminado',
    hintSubagent: 'Una vez, cuando todos los subagentes han terminado.',
    fieldSessionDone: 'Conversación cerrada',
    hintSessionDone: 'Cuando se elimina una conversación.',
    fieldAutoHide: 'Tiempo en pantalla de la tarjeta (ms)',
    hintAutoHide: 'Entre 3 y 8 segundos. Al agotarse, los recordatorios persistentes pasan a la bola y el resto desaparece.',
    fieldScale: 'Escala',
    hintScale: 'De 0,6 a 1,8.',
    fieldSound: 'Sonido',
    hintSound: 'Reproducir un sonido cuando llega un recordatorio.',
    fieldQuiet: 'Horas de silencio',
    hintQuiet: 'Silenciar los recordatorios dentro de la franja. Las aprobaciones y las preguntas nunca se silencian.',
    fieldQuietStart: 'Inicio',
    hintQuietStart: 'Formato de 24 horas, por ejemplo 22:00.',
    fieldQuietEnd: 'Fin',
    fieldHour: 'Hora',
    fieldMinute: 'Minuto',
    hintQuietEnd: 'Formato de 24 horas, por ejemplo 08:00. Puede cruzar la medianoche.',
    save: 'Guardar',
    saving: 'Guardando…',
    saveFailed: 'No se pudo guardar',
    unavailable: 'No editable aquí',
    readOnly: 'Solo lectura',
    overridden: 'Modificado',
    reset: 'Restablecer',
    invalid: 'No válido',
};
const FR = {
    nav: 'Superposition de notifications',
    groupDelivery: 'Diffusion',
    groupEvents: 'Ce qui doit être rappelé',
    groupLook: 'Affichage et son',
    groupQuiet: 'Heures calmes',
    intro: 'Choisissez les rappels qui apparaissent en bas à droite. Les approbations, les questions et les échecs restent jusqu\'à ce que vous les traitiez.',
    fieldOverlay: 'Utiliser la fenêtre flottante',
    hintOverlay: 'Désactivé bascule sur les notifications système. Elles ne font que prévenir — un clic ne fait rien.',
    fieldApproval: 'Approbations',
    hintApproval: 'Quand un appel d\'outil demande votre autorisation.',
    fieldQuestion: 'Questions',
    hintQuestion: 'Quand l\'agent vous pose une question.',
    fieldError: 'Échecs',
    hintError: 'Quand une exécution échoue. Ouvrir la conversation compte comme un traitement.',
    fieldTurnDone: 'Tour terminé',
    hintTurnDone: 'Quand une réponse se termine.',
    fieldSubagent: 'Sous-agent terminé',
    hintSubagent: 'Une fois, quand tous les sous-agents ont terminé.',
    fieldSessionDone: 'Conversation fermée',
    hintSessionDone: 'Quand une conversation est supprimée.',
    fieldAutoHide: 'Durée d\'affichage de la carte (ms)',
    hintAutoHide: 'Entre 3 et 8 secondes. Ensuite, les rappels persistants passent dans la boule et le reste disparaît.',
    fieldScale: 'Échelle',
    hintScale: 'De 0,6 à 1,8.',
    fieldSound: 'Son',
    hintSound: 'Jouer un son à l\'arrivée d\'un rappel.',
    fieldQuiet: 'Heures calmes',
    hintQuiet: 'Couper les rappels dans cette plage. Les approbations et les questions ne sont jamais coupées.',
    fieldQuietStart: 'Début',
    hintQuietStart: '24 heures, par exemple 22:00.',
    fieldQuietEnd: 'Fin',
    fieldHour: 'Heure',
    fieldMinute: 'Minute',
    hintQuietEnd: '24 heures, par exemple 08:00. Peut franchir minuit.',
    save: 'Enregistrer',
    saving: 'Enregistrement…',
    saveFailed: 'Échec de l\'enregistrement',
    unavailable: 'Non modifiable ici',
    readOnly: 'Lecture seule',
    overridden: 'Modifié',
    reset: 'Réinitialiser',
    invalid: 'Invalide',
};
const JA = {
    nav: '通知オーバーレイ',
    groupDelivery: '通知方法',
    groupEvents: '通知する内容',
    groupLook: '表示と音',
    groupQuiet: '邪魔しない時間帯',
    intro: '右下に表示するリマインダーを選びます。承認、質問、エラーは、対応するまで残ります。',
    fieldOverlay: 'オーバーレイで通知する',
    hintOverlay: 'オフにするとシステム通知に切り替わります。通知するだけで、クリックしても何も起きません。',
    fieldApproval: '承認',
    hintApproval: 'ツール呼び出しに承認が必要なとき。',
    fieldQuestion: '質問',
    hintQuestion: 'エージェントから質問があるとき。',
    fieldError: 'エラー',
    hintError: '実行に失敗したとき。その会話を開くと対応済みになります。',
    fieldTurnDone: 'ターン完了',
    hintTurnDone: '応答が終わったとき。',
    fieldSubagent: 'サブエージェント完了',
    hintSubagent: 'すべてのサブエージェントが終わったときに 1 回。',
    fieldSessionDone: '会話の終了',
    hintSessionDone: '会話が削除されたとき。',
    fieldAutoHide: 'カードの表示時間（ミリ秒）',
    hintAutoHide: '3〜8 秒。経過すると、継続的なリマインダーは球にまとまり、それ以外は消えます。',
    fieldScale: '表示倍率',
    hintScale: '0.6〜1.8 倍。',
    fieldSound: '通知音',
    hintSound: 'リマインダーが来たときに音を鳴らします。',
    fieldQuiet: '邪魔しない時間帯',
    hintQuiet: 'この時間帯は通知しません。承認と質問は対象外です。',
    fieldQuietStart: '開始時刻',
    hintQuietStart: '24 時間制、例：22:00。',
    fieldQuietEnd: '終了時刻',
    fieldHour: '時',
    fieldMinute: '分',
    hintQuietEnd: '24 時間制、例：08:00。日をまたいでもかまいません。',
    save: '保存',
    saving: '保存中…',
    saveFailed: '保存できませんでした',
    unavailable: 'ここでは編集できません',
    readOnly: '読み取り専用',
    overridden: '変更あり',
    reset: '既定に戻す',
    invalid: '形式が正しくありません',
};
const PT = {
    nav: 'Sobreposição de notificações',
    groupDelivery: 'Entrega',
    groupEvents: 'Sobre o que lembrar',
    groupLook: 'Exibição e som',
    groupQuiet: 'Horas de silêncio',
    intro: 'Escolha quais lembretes aparecem no canto inferior direito. Aprovações, perguntas e falhas permanecem até você tratá-las.',
    fieldOverlay: 'Usar a janela flutuante',
    hintOverlay: 'Desligado passa a usar notificações do sistema. Elas apenas avisam — clicar não faz nada.',
    fieldApproval: 'Aprovações',
    hintApproval: 'Quando uma chamada de ferramenta precisa da sua autorização.',
    fieldQuestion: 'Perguntas',
    hintQuestion: 'Quando o agente pergunta algo a você.',
    fieldError: 'Falhas',
    hintError: 'Quando uma execução falha. Abrir a conversa conta como tratado.',
    fieldTurnDone: 'Turno concluído',
    hintTurnDone: 'Quando uma resposta termina.',
    fieldSubagent: 'Subagente concluído',
    hintSubagent: 'Uma vez, quando todos os subagentes terminam.',
    fieldSessionDone: 'Conversa encerrada',
    hintSessionDone: 'Quando uma conversa é excluída.',
    fieldAutoHide: 'Tempo do cartão na tela (ms)',
    hintAutoHide: 'Entre 3 e 8 segundos. Ao expirar, os lembretes persistentes vão para a bola e o restante desaparece.',
    fieldScale: 'Escala',
    hintScale: 'De 0,6 a 1,8.',
    fieldSound: 'Som',
    hintSound: 'Tocar um som quando um lembrete chega.',
    fieldQuiet: 'Horas de silêncio',
    hintQuiet: 'Silenciar lembretes nesse intervalo. Aprovações e perguntas nunca são silenciadas.',
    fieldQuietStart: 'Início',
    hintQuietStart: 'Formato 24 horas, como 22:00.',
    fieldQuietEnd: 'Fim',
    fieldHour: 'Hora',
    fieldMinute: 'Minuto',
    hintQuietEnd: 'Formato 24 horas, como 08:00. Pode atravessar a meia-noite.',
    save: 'Salvar',
    saving: 'Salvando…',
    saveFailed: 'Não foi possível salvar',
    unavailable: 'Não editável aqui',
    readOnly: 'Somente leitura',
    overridden: 'Alterado',
    reset: 'Restaurar padrão',
    invalid: 'Inválido',
};
const RU = {
    nav: 'Оверлей уведомлений',
    groupDelivery: 'Доставка',
    groupEvents: 'О чём напоминать',
    groupLook: 'Отображение и звук',
    groupQuiet: 'Тихие часы',
    intro: 'Выберите, какие напоминания показывать в правом нижнем углу. Одобрения, вопросы и ошибки остаются, пока вы их не обработаете.',
    fieldOverlay: 'Использовать оверлей',
    hintOverlay: 'Выключено — использовать системные уведомления. Они только напоминают: щелчок ничего не делает.',
    fieldApproval: 'Одобрения',
    hintApproval: 'Когда вызову инструмента нужно ваше разрешение.',
    fieldQuestion: 'Вопросы',
    hintQuestion: 'Когда агент задаёт вам вопрос.',
    fieldError: 'Ошибки',
    hintError: 'Когда выполнение завершилось неудачей. Открытие разговора считается обработкой.',
    fieldTurnDone: 'Ход завершён',
    hintTurnDone: 'Когда ответ закончен.',
    fieldSubagent: 'Субагент завершён',
    hintSubagent: 'Один раз, когда завершились все субагенты.',
    fieldSessionDone: 'Разговор завершён',
    hintSessionDone: 'Когда разговор удалён.',
    fieldAutoHide: 'Время показа карточки (мс)',
    hintAutoHide: 'От 3 до 8 секунд. После этого постоянные напоминания уходят в шарик, остальные исчезают.',
    fieldScale: 'Масштаб',
    hintScale: 'От 0,6 до 1,8.',
    fieldSound: 'Звук',
    hintSound: 'Проигрывать звук при появлении напоминания.',
    fieldQuiet: 'Тихие часы',
    hintQuiet: 'Не показывать напоминания в этом интервале. Одобрения и вопросы не отключаются.',
    fieldQuietStart: 'Начало',
    hintQuietStart: '24-часовой формат, например 22:00.',
    fieldQuietEnd: 'Конец',
    fieldHour: 'Часы',
    fieldMinute: 'Минуты',
    hintQuietEnd: '24-часовой формат, например 08:00. Может переходить через полночь.',
    save: 'Сохранить',
    saving: 'Сохранение…',
    saveFailed: 'Не удалось сохранить',
    unavailable: 'Здесь не редактируется',
    readOnly: 'Только чтение',
    overridden: 'Изменено',
    reset: 'Сбросить',
    invalid: 'Недопустимо',
};
window.__ModuleLoader__?.load({
    id: NS,
    factory: (require) => ({
        name: NS,
        inject: ['slots', 'locale'],
        apply(ctx) {
            // ── Theme ───────────────────────────────────────────────
            /** DSH marks dark mode with a `data-ds-dark-theme` attribute on `<body>`. */
            const isDark = () => typeof document !== 'undefined'
                && document.body?.hasAttribute?.('data-ds-dark-theme') === true;
            let lastDark = null;
            async function pushTheme() {
                const dark = isDark();
                if (dark === lastDark)
                    return;
                lastDark = dark;
                try {
                    await fetch(THEME, {
                        method: 'POST',
                        headers: { 'content-type': 'application/json' },
                        body: JSON.stringify({ dark }),
                    });
                }
                catch {
                    // Host not ready yet; the next mutation retries.
                    lastDark = null;
                }
            }
            ctx.effect(() => {
                if (typeof document === 'undefined' || typeof MutationObserver === 'undefined') {
                    return () => { };
                }
                const observer = new MutationObserver(() => { void pushTheme(); });
                observer.observe(document.body, {
                    attributes: true,
                    attributeFilter: ['data-ds-dark-theme'],
                });
                void pushTheme();
                return () => observer.disconnect();
            }, 'notify-overlay: theme observer');
            /**
             * Record what the click-to-jump path did, for the Host's trace log.
             *
             * The failure mode is silent by nature — a card is clicked, nothing moves,
             * and there is no error anywhere. Without this line the Host log cannot
             * distinguish "never polled" from "polled but no navigation seam".
             * @param detail - what happened.
             */
            async function reportJump(detail) {
                try {
                    await fetch(JUMP, {
                        method: 'POST',
                        headers: { 'content-type': 'application/json' },
                        body: JSON.stringify({ detail }),
                    });
                }
                catch {
                    // Host gone; the log line is a convenience, not a requirement.
                }
            }
            // ── Pending navigation → open the conversation ─────────
            // The window-side click already called FocusDsh, so DSH is on its way to the
            // foreground. The old guard required `document.hasFocus()` here, which races
            // that transition: the first poll after a click can still see the window
            // unfocused, and the pending id then waits for an unrelated later poll. It
            // also blocked the jump outright when the window was restored from minimized.
            //
            // Visibility is still required (the renderer must be painting), but focus is
            // not: the click just asked for the jump, so honouring it is correct even if
            // this document has not received focus yet — `openSession` works regardless.
            async function drainPending() {
                if (typeof document === 'undefined')
                    return;
                if (document.visibilityState !== 'visible')
                    return;
                let sessionId = null;
                try {
                    const res = await fetch(PENDING, { cache: 'no-store' });
                    if (!res.ok)
                        return;
                    const body = await res.json();
                    sessionId = body?.sessionId ?? null;
                }
                catch {
                    return;
                }
                if (sessionId === null)
                    return;
                try {
                    const workspace = ctx.get('uiWorkspace');
                    if (typeof workspace?.openSession === 'function') {
                        workspace.openSession(sessionId);
                        void reportJump(`openSession ${sessionId}`);
                    }
                    else if (typeof ctx.get('sessions')?.open === 'function') {
                        ctx.get('sessions').open(sessionId);
                        void reportJump(`sessions.open ${sessionId}`);
                    }
                    else {
                        // Neither seam is mounted: record it, because the visible symptom is
                        // "clicked the card and nothing happened".
                        void reportJump(`no navigation seam for ${sessionId}`);
                    }
                }
                catch (error) {
                    void reportJump(`openSession threw: ${String(error)}`);
                }
                try {
                    await fetch(ACK, { method: 'POST' });
                }
                catch {
                    // Host gone; the next poll starts over.
                }
            }
            ctx.effect(() => {
                if (typeof window === 'undefined')
                    return () => { };
                const timer = window.setInterval(() => { void drainPending(); }, POLL_MS);
                const onFocus = () => { void drainPending(); };
                window.addEventListener('focus', onFocus);
                return () => {
                    window.clearInterval(timer);
                    window.removeEventListener('focus', onFocus);
                };
            }, 'notify-overlay: pending poller');
            // ── Window focus ──────────────────────────────────────────
            //
            // The Host only needs one fact: is DSH the window the user is looking at?
            // When it is, the UI already says everything (amber = waiting for an
            // answer, blue = finished), so reminders only ring; when it is not, a card
            // is the only way to be noticed.
            //
            // `hasFocus()` is the honest signal — `visibilityState` alone stays
            // `visible` behind another application, which would silence every reminder
            // for someone working in another window.
            //
            // The main-view session is still reported, but only so the Host can
            // withdraw an error reminder for the conversation being opened.
            let lastPushed = '';
            /**
             * The conversation the main view shows, or null.
             *
             * `ctx.sessions.list` is a store, not a function — the snapshot comes from
             * `list.getSnapshot()`, exactly as the shipped UI reads it
             * (`dsh-client-ui-workspace`, `mainSessionId()`). Calling `list()` throws,
             * and the catch below swallowed that into a permanent `null`, so every
             * reminder looked like it belonged to some other conversation and rang
             * instead of staying quiet.
             */
            function readMainSessionId() {
                try {
                    const sessions = ctx.get('sessions');
                    const byId = sessions?.list?.getSnapshot?.()?.byId;
                    if (byId === undefined)
                        return null;
                    for (const id of Object.keys(byId)) {
                        if ((byId[id]?.retainedBy?.mainView ?? 0) > 0)
                            return id;
                    }
                }
                catch {
                    // Session store unavailable this tick.
                }
                return null;
            }
            async function pushActive() {
                const sessionId = readMainSessionId();
                const focused = typeof document !== 'undefined'
                    && document.visibilityState === 'visible'
                    && document.hasFocus();
                const key = `${sessionId ?? ''}|${focused}`;
                if (key === lastPushed)
                    return;
                const previous = lastPushed;
                lastPushed = key;
                try {
                    await fetch(ACTIVE, {
                        method: 'POST',
                        headers: { 'content-type': 'application/json' },
                        body: JSON.stringify({ sessionId, focused }),
                    });
                }
                catch {
                    // Host gone: forget the sent value so the next tick retries.
                    lastPushed = previous;
                }
            }
            ctx.effect(() => {
                if (typeof window === 'undefined')
                    return () => { };
                const timer = window.setInterval(() => { void pushActive(); }, ACTIVE_POLL_MS);
                const onFocus = () => { void pushActive(); };
                const onVisibility = () => { void pushActive(); };
                window.addEventListener('focus', onFocus);
                window.addEventListener('blur', onFocus);
                document.addEventListener('visibilitychange', onVisibility);
                void pushActive();
                return () => {
                    window.clearInterval(timer);
                    window.removeEventListener('focus', onFocus);
                    window.removeEventListener('blur', onFocus);
                    document.removeEventListener('visibilitychange', onVisibility);
                };
            }, 'notify-overlay: on-screen reporter');
            // The panel's copy lives in the locale catalog, not in a side table: that
            // is what makes it follow a language switch without remounting.
            ctx.effect(() => ctx.locale.register(NS, { zh: ZH, en: EN, de: DE, es: ES, fr: FR, ja: JA, pt: PT, ru: RU }), 'notify-overlay: dictionaries');
            registerSettings(ctx, require);
        },
    }),
});
/**
 * Mount the settings panel into the Plugins page.
 *
 * Everything here is reached through the injected `require`, because this bundle
 * is a classic script: it has no module graph of its own, and the renderer's
 * loader hands each `require` call a module the page already holds.
 * @param ctx - the browser plugin context.
 * @param require - the loader's module resolver for the shared React instance.
 */
function registerSettings(ctx, require) {
    ctx.inject(['slots', 'locale', 'configForms'], (child) => {
        // `configForms` may be absent on surfaces without a configurable profile.
        // Read it through the injected child, never off the root context.
        const forms = child.configForms;
        if (forms === undefined || typeof forms.get !== 'function')
            return;
        let scope;
        try {
            scope = forms.get(CONFIG_NS);
        }
        catch {
            return;
        }
        if (scope === undefined)
            return;
        child.effect(() => child.slots.inject(SETTINGS_SLOT, () => child.slots.register({
            name: SETTINGS_SLOT,
            // Keyed slot: the page looks the entry up by the bundle's package name, so
            // `key` is required. `id` would register an entry nobody dispatches.
            key: NS,
            locale: NS,
            inject: () => createPanel(ctx, scope, require, child),
        }, SettingsPanel)), 'notify-overlay: settings panel');
    });
}
/**
 * Stylesheet for the panel.
 *
 * Client bundles cannot import CSS, so DSH's own plugins inline a `<style>`. The
 * panel renders inside an official card on the Plugins page, so only the form
 * itself is dressed here — no outer card, no heading. Every colour is a
 * `--dsw-alias-*` token; a raw hex value would be wrong in one of the two themes.
 *
 * Geometry mirrors the shipped plugin settings pages: 0.5px separators, 14px row
 * titles, 12.5–13px secondary text, 28px controls.
 */
const PANEL_CSS = `
.nsh-form{box-sizing:border-box;display:grid;gap:18px;padding:16px 0}
.nsh-group{display:grid;gap:2px}
.nsh-groupTitle{margin:0 0 4px;font-size:12px;font-weight:600;color:var(--dsw-alias-label-tertiary);letter-spacing:.04em}
.nsh-row{display:flex;align-items:center;justify-content:space-between;gap:16px;padding:10px 0;border-bottom:0.5px solid var(--dsw-alias-border-l2)}
.nsh-row:last-child{border-bottom:0}
.nsh-rowText{flex:1;min-width:0;display:grid;gap:3px}
.nsh-rowTitle{font-size:14px;line-height:20px;color:var(--dsw-alias-label-primary)}
.nsh-rowDesc{margin:0;color:var(--dsw-alias-label-tertiary);font-size:12.5px;line-height:18px}
.nsh-field{flex:none;display:flex;align-items:center;gap:8px}
.nsh-switch{box-sizing:border-box;flex:none;display:flex;align-items:center;width:36px;height:20px;padding:2px;border:0;border-radius:999px;corner-shape:round;background:var(--dsw-alias-border-l3);cursor:pointer}
.nsh-switch[aria-checked="true"]{background:var(--dsw-alias-brand-primary)}
.nsh-switch:focus-visible{outline:var(--dsw-focus-ring-width) solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary));outline-offset:2px}
.nsh-switch:disabled{cursor:default;opacity:.5}
.nsh-switchThumb{width:16px;height:16px;border-radius:50%;corner-shape:round;background:var(--dsw-alias-switch-thumb);transition:transform 120ms ease}
.nsh-switch[aria-checked="true"] .nsh-switchThumb{background:var(--dsw-alias-label-primary-foreground);transform:translateX(16px)}
.nsh-number{appearance:none;width:88px;height:28px;box-sizing:border-box;border:1px solid var(--dsw-alias-border-l2);border-radius:8px;background:var(--dsw-alias-bg-layer-3);color:var(--dsw-alias-label-primary);font:inherit;font-size:13px;font-variant-numeric:tabular-nums;padding:0 8px}
.nsh-number:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:1px}
.nsh-number[aria-invalid="true"]{border-color:var(--dsw-alias-state-error-primary)}
.nsh-number:disabled{opacity:.45}
/* 时段：两个等宽数字框加冒号，不用原生 time 控件（它会弹出不跟主题的系统选择器）。 */
.nsh-clockGroup{display:inline-flex;align-items:center;gap:4px}
.nsh-clock{appearance:none;width:34px;height:28px;box-sizing:border-box;border:1px solid var(--dsw-alias-border-l2);border-radius:8px;background:var(--dsw-alias-bg-layer-3);color:var(--dsw-alias-label-primary);font:inherit;font-size:13px;font-variant-numeric:tabular-nums;text-align:center;padding:0}
.nsh-clock:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:1px}
.nsh-clock:disabled{opacity:.45}
.nsh-colon{color:var(--dsw-alias-label-tertiary);font-size:13px;line-height:1;user-select:none}
/* 依赖项关闭时整行（标题+说明+控件）一起变淡，明确「现在不生效」。 */
.nsh-row[data-dimmed="true"] .nsh-rowTitle,.nsh-row[data-dimmed="true"] .nsh-rowDesc,.nsh-row[data-dimmed="true"] .nsh-colon{opacity:.5}
.nsh-status{margin:0;font-size:12.5px;line-height:18px;color:var(--dsw-alias-label-secondary)}
.nsh-status[data-error="true"]{color:var(--dsw-alias-state-error-primary)}
`;
/** Element id carrying {@link PANEL_CSS}, so it is inserted exactly once. */
const STYLE_ID = 'dsh-notify-overlay-settings-css';
/**
 * Insert the panel stylesheet, once per page.
 * @returns a disposer that removes the tag when this plugin unloads.
 */
function injectStyles() {
    if (typeof document === 'undefined')
        return () => { };
    if (document.getElementById(STYLE_ID) !== null)
        return () => { };
    const style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = PANEL_CSS;
    document.head.appendChild(style);
    return () => {
        if (style.parentNode !== null)
            style.parentNode.removeChild(style);
    };
}
/**
 * Rows, grouped the way the panel renders them.
 *
 * Grouping is presentation only: every row writes one config key, and the Host
 * schema is flat.
 */
const GROUPS = [
    {
        titleKey: 'groupDelivery',
        fields: [
            { field: 'overlay', kind: 'switch', labelKey: 'fieldOverlay', hintKey: 'hintOverlay' },
        ],
    },
    {
        titleKey: 'groupEvents',
        fields: [
            { field: 'approval', kind: 'switch', labelKey: 'fieldApproval', hintKey: 'hintApproval' },
            { field: 'question', kind: 'switch', labelKey: 'fieldQuestion', hintKey: 'hintQuestion' },
            { field: 'error', kind: 'switch', labelKey: 'fieldError', hintKey: 'hintError' },
            { field: 'turnDone', kind: 'switch', labelKey: 'fieldTurnDone', hintKey: 'hintTurnDone' },
            { field: 'subagent', kind: 'switch', labelKey: 'fieldSubagent', hintKey: 'hintSubagent' },
            { field: 'sessionDone', kind: 'switch', labelKey: 'fieldSessionDone', hintKey: 'hintSessionDone' },
        ],
    },
    {
        titleKey: 'groupLook',
        fields: [
            { field: 'autoHideMs', kind: 'number', labelKey: 'fieldAutoHide', hintKey: 'hintAutoHide', min: 3000, max: 8000 },
            { field: 'scale', kind: 'number', labelKey: 'fieldScale', hintKey: 'hintScale', min: 0.6, max: 1.8 },
            { field: 'sound', kind: 'switch', labelKey: 'fieldSound', hintKey: 'hintSound' },
        ],
    },
    {
        titleKey: 'groupQuiet',
        fields: [
            { field: 'quietHours', kind: 'switch', labelKey: 'fieldQuiet', hintKey: 'hintQuiet' },
            { field: 'quietStart', kind: 'clock', labelKey: 'fieldQuietStart', hintKey: 'hintQuietStart', dependsOn: 'quietHours' },
            { field: 'quietEnd', kind: 'clock', labelKey: 'fieldQuietEnd', hintKey: 'hintQuietEnd', dependsOn: 'quietHours' },
        ],
    },
];
/** Every configurable key, in display order. */
const FIELDS = GROUPS.flatMap((group) => group.fields);
/** The `HH:MM` shape the Host accepts for `quietStart` / `quietEnd`. */
const CLOCK_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;
/**
 * Whether the Host's schema would accept a candidate value.
 *
 * The panel writes on change instead of staging a draft, so it must reject bad
 * input itself — a rejected write would otherwise look like a control that
 * silently springs back.
 * @param spec - the row being edited.
 * @param value - the candidate value.
 * @returns true when the value may be written.
 */
function accepts(spec, value) {
    if (spec.kind === 'switch')
        return typeof value === 'boolean';
    if (spec.kind === 'number') {
        if (typeof value !== 'number' || !Number.isFinite(value))
            return false;
        if (spec.min !== undefined && value < spec.min)
            return false;
        if (spec.max !== undefined && value > spec.max)
            return false;
        return true;
    }
    if (typeof value !== 'string')
        return false;
    return CLOCK_PATTERN.test(value);
}
/**
 * Build the props the panel body receives.
 *
 * Unlike the staged `SettingsFormModel` the shipped text forms use, this panel
 * writes straight through: flipping a switch calls `scope.set(key, value)`. A
 * reminder toggle has no draft state worth previewing, and a save button would
 * make "off" ambiguous until pressed.
 * @param ctx - plugin context, used for locale.
 * @param scope - the config form from `configForms.get`.
 * @param require - the loader's module resolver.
 * @param child - the injected child context that owns the subscription.
 * @returns props for {@link SettingsPanel}.
 */
function createPanel(ctx, scope, require, child) {
    // The live snapshot is the panel's single source of truth; a write goes to the
    // Host and comes back through this subscription, so no local mirror can drift.
    const read = () => {
        const snapshot = scope.getSnapshot() ?? {};
        return (snapshot.value ?? {});
    };
    let current = read();
    let failed = false;
    const listeners = new Set();
    const notify = () => {
        for (const listener of listeners)
            listener();
    };
    /**
     * The snapshot handed to React.
     *
     * `useSyncExternalStore` compares this by reference on every render; returning
     * a freshly built object each call makes React believe the store changed on
     * every render, which spins until "Maximum update depth exceeded" tears the
     * page down. Keep one object and replace it only when something really moved.
     */
    let snapshot = { value: current, failed, writable: true };
    const refresh = () => {
        const shell = scope.getSnapshot() ?? {};
        const next = {
            value: current,
            failed,
            writable: shell.status === 'ready' && shell.writable !== false,
        };
        if (next.value === snapshot.value && next.failed === snapshot.failed && next.writable === snapshot.writable) {
            return;
        }
        snapshot = next;
        notify();
    };
    child.effect(() => {
        const dispose = scope.subscribe(() => {
            current = read();
            refresh();
        });
        refresh();
        return () => {
            if (typeof dispose === 'function')
                dispose();
            listeners.clear();
        };
    }, 'notify-overlay: settings subscription');
    child.effect(() => injectStyles(), 'notify-overlay: settings styles');
    // `bind` returns a translator closed over the catalog: it resolves against the
    // active language on every call, so a language switch re-renders correctly.
    const t = ctx.locale.bind(NS);
    return {
        hooks: {
            // Exposed to the component as `useNotifyOverlayPanel`.
            notifyOverlayPanel: {
                getSnapshot: () => snapshot,
                subscribe: (listener) => {
                    listeners.add(listener);
                    return () => listeners.delete(listener);
                },
            },
        },
        t,
        groups: GROUPS,
        write: (spec, value) => {
            if (!accepts(spec, value))
                return false;
            failed = false;
            // Optimistic: reflect the change at once so the control does not lag, then
            // let the Host echo decide whether it stuck.
            current = { ...current, [spec.field]: value };
            refresh();
            try {
                Promise.resolve(scope.set(spec.field, value)).then((accepted) => {
                    if (accepted === false) {
                        failed = true;
                        current = read();
                        refresh();
                    }
                }, () => {
                    failed = true;
                    current = read();
                    refresh();
                });
            }
            catch {
                failed = true;
                current = read();
                refresh();
                return false;
            }
            return true;
        },
        react: require('react'),
    };
}
/**
 * One labelled row: text on the left, the control on the right.
 *
 * Kept as its own component so the numeric and clock rows may hold draft state:
 * calling `useState` from a helper that is merely invoked during `map` would run
 * a different number of hooks per render and take the tree down.
 * @param props - row copy plus the control element.
 */
function Row(props) {
    const h = props.react.createElement;
    return h('div', {
        className: 'nsh-row',
        'data-dimmed': props.dimmed === true ? 'true' : undefined,
    }, [
        h('label', { className: 'nsh-rowText', key: 'text', htmlFor: props.id }, [
            h('span', { className: 'nsh-rowTitle', key: 'title' }, props.title),
            h('span', { className: 'nsh-rowDesc', key: 'desc' }, props.desc),
        ]),
        h('span', { className: 'nsh-field', key: 'field' }, props.control),
    ]);
}
/**
 * A boolean row.
 * @param props - panel props plus the field spec.
 */
function SwitchRow(props) {
    const h = props.react.createElement;
    const spec = props.spec;
    const checked = props.value === true;
    return h(Row, {
        react: props.react,
        title: props.t(spec.labelKey),
        desc: props.t(spec.hintKey),
        control: h('button', {
            className: 'nsh-switch',
            type: 'button',
            role: 'switch',
            'aria-checked': checked,
            'aria-label': props.t(spec.labelKey),
            disabled: props.writable === false,
            onClick: () => props.write(spec, !checked),
        }, h('span', { className: 'nsh-switchThumb', 'aria-hidden': true })),
    });
}
/**
 * A numeric row.
 *
 * The draft is local so an out-of-range intermediate value (`80` on the way to
 * `8000`) is never written; it commits on blur or Enter.
 * @param props - panel props plus the field spec.
 */
function NumberRow(props) {
    const React = props.react;
    const h = React.createElement;
    const spec = props.spec;
    const id = `nsh-${spec.field}`;
    const stored = props.value;
    const [draft, setDraft] = React.useState(String(stored ?? ''));
    const [focused, setFocused] = React.useState(false);
    React.useEffect(() => {
        if (!focused)
            setDraft(String(stored ?? ''));
    }, [stored, focused]);
    const commit = () => {
        if (draft.trim() === '')
            return;
        const parsed = Number(draft);
        if (accepts(spec, parsed))
            props.write(spec, parsed);
        else
            setDraft(String(stored ?? ''));
    };
    const invalid = draft.trim() !== '' && !accepts(spec, Number(draft));
    return h(Row, {
        react: React,
        id,
        dimmed: props.dimmed,
        title: props.t(spec.labelKey),
        desc: props.t(spec.hintKey),
        control: h('input', {
            id,
            className: 'nsh-number',
            type: 'number',
            value: draft,
            min: spec.min,
            max: spec.max,
            disabled: props.writable === false || props.dimmed === true,
            'aria-invalid': invalid ? 'true' : undefined,
            onFocus: () => setFocused(true),
            onChange: (event) => setDraft(event.target.value),
            onBlur: () => { setFocused(false); commit(); },
            onKeyDown: (event) => {
                if (event.key === 'Enter')
                    commit();
                if (event.key === 'Escape')
                    setDraft(String(stored ?? ''));
            },
        }),
    });
}
/**
 * A `HH:MM` row.
 *
 * Two plain digit inputs and a colon, not `type="time"`: the browser's native
 * time control opens an unstyled OS picker that ignores every theme token and
 * spills outside the card (seen in practice), so the field is composed by hand.
 *
 * The draft is local and commits on blur or Enter, so dragging from `22:00` to
 * `08:00` does not write `02:00` on the way through.
 * @param props - panel props plus the field spec.
 */
function ClockRow(props) {
    const React = props.react;
    const h = React.createElement;
    const spec = props.spec;
    const id = `nsh-${spec.field}`;
    const stored = String(props.value ?? '');
    const disabled = props.writable === false || props.dimmed === true;
    /** Split `HH:MM` into its two halves; anything malformed starts empty. */
    const parts = () => {
        const match = /^(\d{1,2}):(\d{2})$/.exec(stored);
        if (match === null)
            return ['', ''];
        return [match[1] ?? '', match[2] ?? ''];
    };
    const [hour, setHour] = React.useState(parts()[0]);
    const [minute, setMinute] = React.useState(parts()[1]);
    const [focused, setFocused] = React.useState(false);
    React.useEffect(() => {
        if (focused)
            return;
        const [h0, m0] = parts();
        setHour(h0);
        setMinute(m0);
    }, [stored, focused]);
    const commit = () => {
        const hh = hour.padStart(2, '0');
        const mm = minute.padStart(2, '0');
        const next = `${hh}:${mm}`;
        if (CLOCK_PATTERN.test(next)) {
            if (next !== stored)
                props.write(spec, next);
            return;
        }
        const [h0, m0] = parts();
        setHour(h0);
        setMinute(m0);
    };
    /** Two digits max, numeric only; the caller clamps the range on commit. */
    const digits = (value) => value.replace(/\D/g, '').slice(0, 2);
    const box = (key, value, set, max, label) => h('input', {
        key,
        className: 'nsh-clock',
        type: 'text',
        inputMode: 'numeric',
        maxLength: 2,
        value,
        disabled,
        'aria-label': label,
        onFocus: () => setFocused(true),
        onChange: (event) => {
            const next = digits(event.target.value);
            // Typing `9` into a two-digit slot means `09`, not an invalid `9`.
            if (next.length === 2 && Number(next) > max)
                return;
            set(next);
        },
        onBlur: () => { setFocused(false); commit(); },
        onKeyDown: (event) => {
            if (event.key === 'Enter')
                commit();
            if (event.key === 'Escape') {
                const [h0, m0] = parts();
                setHour(h0);
                setMinute(m0);
            }
            if (event.key === ':' || event.key === 'ArrowRight') {
                // `:` jumps to the minutes box, the way a time field should.
                const sibling = event.target
                    ?.nextElementSibling;
                sibling?.focus?.();
            }
        },
    });
    return h(Row, {
        react: React,
        id,
        title: props.t(spec.labelKey),
        desc: props.t(spec.hintKey),
        control: h('span', { className: 'nsh-clockGroup' }, [
            box('h', hour, setHour, 23, props.t('fieldHour')),
            h('span', { className: 'nsh-colon', key: ':' }, ':'),
            box('m', minute, setMinute, 59, props.t('fieldMinute')),
        ]),
    });
}
/**
 * The panel body.
 *
 * Uses the page's shared React instance; bundling a second copy would break hooks.
 * @param props - the object `createPanel` returned.
 */
function SettingsPanel(props) {
    const h = props.react.createElement;
    const state = props.useNotifyOverlayPanel((value) => value);
    const shared = {
        react: props.react,
        t: props.t,
        write: props.write,
        writable: state.writable,
    };
    const renderRow = (spec) => {
        const value = state.value[spec.field];
        // A dependent row is inert while its switch is off: the quiet-hour times
        // describe a schedule nothing consults, so leaving them editable reads as a
        // control that does nothing.
        const dimmed = spec.dependsOn !== undefined && state.value[spec.dependsOn] !== true;
        if (spec.kind === 'switch')
            return h(SwitchRow, { key: spec.field, ...shared, spec, value });
        if (spec.kind === 'number')
            return h(NumberRow, { key: spec.field, ...shared, spec, value, dimmed });
        return h(ClockRow, { key: spec.field, ...shared, spec, value, dimmed });
    };
    const groups = props.groups.map((group) => h('div', { className: 'nsh-group', key: group.titleKey }, [
        h('p', { className: 'nsh-groupTitle', key: 'title' }, props.t(group.titleKey)),
        ...group.fields.map(renderRow),
    ]));
    return h('div', { className: 'nsh-form' }, [
        state.failed
            ? h('p', { className: 'nsh-status', 'data-error': 'true', role: 'alert', key: 'err' }, props.t('saveFailed'))
            : null,
        ...groups,
    ]);
}
})();
