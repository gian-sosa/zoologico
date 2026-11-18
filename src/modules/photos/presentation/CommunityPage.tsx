import PhotoWall from './PhotoWall'
import { useVisitorPhotos } from '../application/index'
import '../../../styles/discovery-pages.css'
import './CommunityPage.css'

export default function CommunityPage() {
  const api = useVisitorPhotos()

  return (
    <main className="discovery-page community-page">
      <header className="discovery-intro">
        <div className="discovery-container">
          <h1>Momentos que<br /><span>se vuelven recuerdos.</span></h1>
        </div>
      </header>

      <div className="discovery-container discovery-content">
        <PhotoWall api={api} />
      </div>
    </main>
  )
}
