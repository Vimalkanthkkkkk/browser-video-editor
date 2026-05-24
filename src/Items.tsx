import { useState, useRef, useEffect } from "react";

export function Items({videoref , id , dragStartRef2}:{videoref :React.RefObject<HTMLVideoElement | null>  , id : string , dragStartRef2 :React.RefObject<{x: number,y: number} | null>}){
    const [isDragging, setIsDragging] = useState(false);
    const containerRef2 = useRef<HTMLDivElement>(null);
    const dragStartRef = useRef({ x: 0, y: 0 });
    const [Position, setPosition] = useState({ x: 10, y: 10 });
    const handleMouseDown = (e: React.MouseEvent) => {
        e.preventDefault();
        const textRect = containerRef2.current!.getBoundingClientRect();
        dragStartRef.current = {
        x: e.clientX - textRect.left,
        y: e.clientY - textRect.top,
        };
        setIsDragging(true);
    };

    useEffect(() => {
        const handleMouseMove = (e: MouseEvent) => {
            if (!isDragging || !videoref.current) return;
            const videoRect = videoref.current.getBoundingClientRect();
            const textRect = containerRef2.current!.getBoundingClientRect();
            let x =
                e.clientX - videoRect.left - dragStartRef.current.x;
            let y =
                e.clientY - videoRect.top - dragStartRef.current.y;
            x = Math.max(-textRect.width, Math.min(x, videoRect.width+2));
            y = Math.max(-textRect.height, Math.min(y, videoRect.height));
            setPosition({ x, y });
            dragStartRef2.current = {
                x:x,
                y:y
            };
        };

        const handleMouseUp = () => setIsDragging(false);
        window.addEventListener("mousemove", handleMouseMove);
        window.addEventListener("mouseup", handleMouseUp);

        return () => {
            window.removeEventListener("mousemove", handleMouseMove);
            window.removeEventListener("mouseup", handleMouseUp);
        };
    }, [isDragging]);

    return (
        <div 
            ref={containerRef2}
            id={id}
            style={{
                background:"red",
                width:"100px" , 
                height:"100px" , 
                position:"absolute",
                left: `${Position.x}px`,
                top: `${Position.y}px`,
                zIndex:100,
                cursor: isDragging ? "grabbing" : "move",
                pointerEvents:"auto",
                opacity:1

        }}
        onMouseDown={handleMouseDown}
        ></div>
    )

}