import { Router } from 'express';
import ensureAuthenticated from '@src/auth/middlewares/ensureAuthenticated';
import { NotificationController } from '@src/notifications/notification.controller';

const notificationRouter = Router();

notificationRouter.use(ensureAuthenticated);

notificationRouter.get('/', NotificationController.list);
notificationRouter.get('/stream', NotificationController.stream);
notificationRouter.patch('/read-all', NotificationController.markAllRead);
notificationRouter.patch('/:notificationId/read', NotificationController.markRead);
notificationRouter.delete('/:notificationId', NotificationController.remove);
notificationRouter.post('/payment-nudge', NotificationController.sendPaymentNudge);

export default notificationRouter;
