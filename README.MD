SCREEN RECORDING: <video controls src="20251216-0654-13.9059033.mp4" title="Title"></video>


OVERVIEW
The app draws a cubic Bézier curve on an HTML5 canvas using four control points.
The two endpoints stay fixed, while the two inner control points move with a simple spring–damping system that reacts to mouse movement.

WORKING
	The curve is defined as
    B(t)=(1-t)^3 P_0+3(1-t)^2 tP_1+3(1-t)t^2 P_2+t^3 P_3 for t∈[0,1].
	The derivative is
    B^' (t)=3(1-t)^2 (P_1-P_0)+6(1-t)t(P_2-P_1)+3t^2 (P_3-P_2).
    This derivative is normalized and used to draw short tangent lines along the curve.
	The inner control points P_1 and P_2 are treated like masses on springs:
	a=-k(x-x_"target" )-cv
	Position and velocity are updated each frame with simple Euler integration.
	Mouse position is mapped to “target” positions for P_1 and P_2, so moving the mouse pulls the rope into a bow shape and then it settles back with a springy motion.

TECH STACK AND STRUCTURE
	Plain HTML + CSS for the page shell.
	HTML5 Canvas 2D context for drawing.
	Vanilla JavaScript for:
	Bézier and derivative math.
	Spring physics and integration.
	Mouse input handling.
	The animation loop using requestAnimationFrame.
The code is organized into small sections: vector helpers, Bézier functions, physics update, input mapping, and rendering.
How to run
	Place the HTML file and script.js in the same folder.
	Open the HTML file in browser.
	Move your mouse over the canvas to tug the rope and watch the curve, control points, and tangents update in real time.
 
