import Article from '#articles/models/article'
import Swipe from '#articles/models/swipe'
import type { RecordSwipeInput } from '#articles/types/swipe_service'
import type User from '#users/models/user'

export default class SwipeService {
  /** Remembers the answer: right keeps the article in the user's list, left only passes. */
  async record({ user, articleUuid, direction }: RecordSwipeInput) {
    const article = await Article.findOrFail(articleUuid)
    return Swipe.updateOrCreate({ userUuid: user.uuid, articleUuid: article.uuid }, { direction })
  }

  /** Takes an article out of the user's list; it may be dealt again. */
  async remove(user: User, articleUuid: string) {
    await Swipe.query().where('user_uuid', user.uuid).where('article_uuid', articleUuid).delete()
  }

  /** "Start over": the passes are dealt again, the liked articles stay in the list. */
  async reset(user: User) {
    await Swipe.query().where('user_uuid', user.uuid).where('direction', 'left').delete()
  }
}
