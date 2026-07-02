import React from "react"
import { cn } from "../../lib/utils"

const Avatar = React.forwardRef(({ className, src, alt, fallback, ...props }, ref) => {
  return (
    <div
      ref={ref}
      className={cn("relative flex h-10 w-10 shrink-0 overflow-hidden rounded-full bg-muted font-bold text-current select-none items-center justify-center", className)}
      {...props}
    >
      {src ? (
        <img className="aspect-square h-full w-full object-cover" src={src} alt={alt || "Avatar"} />
      ) : (
        <span className="flex h-full w-full items-center justify-center uppercase font-bold text-inherit leading-none">
          {fallback || "?"}
        </span>
      )}
    </div>
  )
})
Avatar.displayName = "Avatar"

export { Avatar }

