import { TimelineProvider } from "./TimelineContext";
import VideoCanvasTwo from "./VideoCanvas_changes";
import { LayersProvider } from "./LayersContext";

function VideoEdit(){
 return <TimelineProvider>
            <LayersProvider>
                <VideoCanvasTwo/>
            </LayersProvider>  
        </TimelineProvider>
}

export default VideoEdit;