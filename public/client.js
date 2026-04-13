from direct.showbase.ShowBase import ShowBase
from panda3d.core import (
    CollisionTraverser, CollisionNode, CollisionHandlerQueue, 
    CollisionRay, GeomNode, WindowProperties, TextNode
)
from direct.gui.OnscreenText import OnscreenText
import random

class ShooterGame(ShowBase):
    def __init__(self):
        super().__init__(self)

        # 1. Window & Mouse Settings
        props = WindowProperties()
        props.setCursorHidden(True)
        props.setMouseMode(WindowProperties.M_relative)
        self.win.requestProperties(props)

        # 2. Setup Environment
        self.scene = self.loader.loadModel("models/environment")
        self.scene.reparentTo(self.render)
        self.scene.setScale(0.25, 0.25, 0.25)
        self.scene.setPos(-8, 42, 0)

        # 3. Setup Targets (Pandas)
        self.score = 0
        self.score_text = OnscreenText(text="Score: 0", pos=(-1.1, 0.9), scale=0.07, fg=(1,1,1,1), align=TextNode.ALeft)
        
        for i in range(10):
            target = self.loader.loadModel("models/panda-model")
            target.reparentTo(self.render)
            target.setPos(random.uniform(-20, 20), random.uniform(30, 60), 0)
            target.setScale(0.005)
            # Tag it so we can identify it in the 'shoot' logic
            target.setTag('target', 'true')
            # Give it a collision mask so the ray can "hit" the geometry
            target.setCollideMask(GeomNode.getDefaultCollideMask())

        # 4. Crosshair (Simple '+' in the middle)
        OnscreenText(text="+", pos=(0, -0.02), scale=0.1, fg=(0,1,0,1), align=TextNode.ACenter)

        # 5. Collision Logic (The Raycaster)
        self.picker = CollisionTraverser()
        self.handler = CollisionHandlerQueue()
        
        self.pickerNode = CollisionNode('mouseRay')
        self.pickerNP = self.camera.attachNewNode(self.pickerNode)
        self.pickerRay = CollisionRay()
        self.pickerNode.addSolid(self.pickerRay)
        self.picker.addCollider(self.pickerNP, self.handler)

        # 6. Inputs & Tasks
        self.disableMouse() # Take control of the camera
        self.accept("mouse1", self.shoot)
        self.accept("escape", self.quit_game)
        
        self.taskMgr.add(self.update_camera, "UpdateCameraTask")

    def update_camera(self, task):
        if self.mouseWatcherNode.hasMouse():
            m_pos = self.mouseWatcherNode.getMouse()
            # Sensitivity adjustment
            self.camera.setH(self.camera.getH() - m_pos.getX() * 40)
            self.camera.setP(self.camera.getP() + m_pos.getY() * 40)
            
            # Re-center mouse to allow infinite rotation
            self.win.movePointer(0, self.win.getXSize() // 2, self.win.getYSize() // 2)
        return task.cont

    def shoot(self):
        # We always shoot from center screen (0,0) because mouse is locked
        self.pickerRay.setFromLens(self.camNode, 0, 0)
        self.picker.traverse(self.render)

        if self.handler.getNumEntries() > 0:
            self.handler.sortEntries()
            picked_obj = self.handler.getEntry(0).getIntoNodePath()
            
            # Search upwards through the node hierarchy for our tag
            target = picked_obj.findNetTag('target')
            
            if not target.isEmpty():
                target.removeNode()
                self.score += 1
                self.score_text.setText(f"Score: {self.score}")
                print("Hit!")
            else:
                print(f"Miss! Hit: {picked_obj.getName()}")

    def quit_game(self):
        import sys
        sys.exit()

app = ShooterGame()
app.run()
