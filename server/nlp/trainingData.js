// Example reports used to train the severity and category classifiers.
// After changing them, run: npm run train
//
// emergency - people may be in danger right now
// serious   - needs quick action, but nobody is in immediate danger
// ordinary  - everyday problems, including harmless ones that use scary words
module.exports = {
    emergency: {
        Safety: [
            "my roommate cut her wrist",
            "the lab is full of gas and people are coughing",
            "someone is lying on the ground and not waking up",
            "classmate fell down the stairs and can't move",
            "strangers entered the girls hostel",
            "students are running because of a loud blast",
            "cylinder in the canteen is hissing",
            "a girl is being followed by a man",
            "there is a leopard near the hostel",
            "someone drank phenyl",
            "machine caught my friend's hand in the workshop",
            "bench caught fire",
            "someone set fire to the notice board",
            "the gas stove won't turn off and it stinks of gas",
            "guys with sticks are at the gate",
            "I can't open the door from inside, please let me out",
            "his throat is swelling after eating something",
            "a wasp stung him and his face is swollen",
            "a van reversed into a student",
            "fire in the chemistry lab", "the canteen kitchen is on fire",
            "flames near the generator", "thick smoke in the corridor",
            "something is burning in the store room", "the waste pile was set on fire",
            "a car is burning in the parking area", "burning smell and smoke from the server room",
            "strong gas smell in the mess", "gas is leaking and it is hard to breathe",
            "the lab is filled with some gas", "everyone is coughing because of fumes",
            "hissing sound from the gas cylinder", "acid spilled on a student",
            "toxic chemical spilled on the floor", "chemical splashed into someone's eyes",
            "loud explosion heard from the workshop", "something blew up in the lab",
            "a battery exploded while charging", "there was a big bang and people are running",
            "someone is unconscious", "a student is not waking up",
            "he fell and is not moving", "a girl fainted in class",
            "someone is lying on the floor and not responding", "my friend is bleeding a lot",
            "a boy cut his arm deeply on the glass", "student hurt her head and is dizzy",
            "he broke his leg on the stairs", "fell down the steps and can't walk",
            "a worker fell from the ladder", "someone fell from the terrace",
            "finger got crushed in the machine", "hand stuck in the lathe machine",
            "his arm is caught in the door of the lift", "someone is having a heart attack",
            "professor has severe chest pain", "a student is having fits",
            "he can't breathe properly", "she is choking on food",
            "many students are sick after eating in the canteen",
            "a student swallowed cleaning liquid", "someone took too many pills",
            "someone got burns from boiling water", "a bike hit a student on campus",
            "two scooters crashed at the gate", "a car ran over someone's foot",
            "a student is drowning in the pool", "please call an ambulance",
            "someone has died", "found a body behind the building",
            "a person is trying to kill himself", "a girl is standing on the edge of the terrace and crying",
            "my hostel mate is hurting herself", "students are hitting each other",
            "a gang is beating up a boy", "a man is carrying a weapon",
            "someone pulled out a knife", "someone threatened to shoot",
            "outsiders broke into the hostel at night", "unknown men entered the ladies hostel",
            "a stranger is chasing a girl", "a man is following me",
            "someone grabbed a girl near the gate", "a student was molested",
            "someone is trying to break the door of our room and we are scared",
            "a huge fight broke out near the canteen", "a mob is attacking the office",
            "we are trapped in the elevator", "lift stopped between floors with people inside",
            "someone is stuck inside the washroom and shouting for help",
            "children are locked in the room", "can't get out of the lab, the door jammed",
            "a snake entered the classroom", "a poisonous snake near the hostel",
            "dog attacked a student", "a monkey bit someone", "bees are stinging people",
            "a wild animal was seen inside campus", "crowd is pushing and people are falling over each other",
            "the ground is shaking", "the fire alarm won't stop and people are leaving the building",
            "bomb threat received", "there is an unattended bag making a ticking sound",
            "help, it is an emergency", "someone's life is in danger"
        ],
        Electrical: [
            "short ckt in the seminar hall",
            "current is passing through the water pipe",
            "the power line is down on the walkway",
            "transformer burst with a loud bang",
            "there's a wire lying in a puddle",
            "switch gave me a jolt",
            "water has entered the electrical room",
            "no one has noticed the wire on fire behind the library",
            "sparks are flying from the switchboard", "the socket caught sparks when touched",
            "short circuit in the seminar hall", "short circuit and lights went off with a bang",
            "got a current when I touched the switch", "the metal door gives current",
            "I felt a jolt when touching the water cooler", "a live wire is lying on the ground",
            "electric cable fell on the footpath", "wire is lying in water",
            "water is getting into the switch box", "rain water is flowing into the electrical panel",
            "water entered the power room", "the electric pole has fallen",
            "transformer blew up", "transformer is making loud noise and sparking",
            "a worker got electrocuted", "the plug point is smoking",
            "power line snapped and is hanging over the road", "bare wires touching the metal railing",
            "the charger burst while plugged in"
        ],
        Infrastructure: [
            "roof tiles are coming down in the workshop",
            "old building wall is leaning dangerously",
            "the stage gave way during practice",
            "the ceiling is making cracking sounds and dust is falling on us",
            "the lift door opened but there was no lift",
            "a shelf fell on my classmate",
            "part of the ceiling came down", "concrete pieces are falling from the building",
            "the roof is collapsing", "wall is tilting and may come down any moment",
            "the building is shaking", "a pillar is breaking apart",
            "the ceiling fan is about to come down on students", "a fan came down in class",
            "a heavy tree has fallen on the road", "a tree is about to fall on the building",
            "glass panel fell from the top floor", "tiles are dropping from the roof onto people",
            "the balcony is breaking", "the stairs gave way while people were on them",
            "the lift went down very fast by itself", "lift doors open with no lift there, just an empty shaft",
            "the scaffolding came crashing down", "someone fell into an open manhole",
            "the compound wall fell on parked bikes"
        ],
        Water: [
            "water is rising fast in the basement and people are inside",
            "the water tank burst and flooded the hostel with people inside"
        ]
    },

    serious: {
        Safety: [
            "fire extinguishers are missing", "the fire exit is blocked with furniture",
            "fire alarm is not working", "smoke detector is broken",
            "seniors are ragging first years", "someone is harassing students online",
            "a staff member makes inappropriate comments", "suspicious person roaming at night",
            "drunk people near the gate every evening", "students taking drugs behind the block",
            "my laptop was stolen from the library", "stray dogs chase students",
            "no security guard at the back gate at night", "honeycomb near the classroom window"
        ],
        Electrical: [
            "exposed wiring near the stairs", "switchboard cover is missing and wires are visible",
            "the socket gets very hot", "burn marks around the plug point",
            "no electricity in the whole block", "power has been off since morning",
            "street lights are off and the road is completely dark", "voltage fluctuation is damaging computers"
        ],
        Infrastructure: [
            "manhole without a cover near the library", "railing on the third floor is loose",
            "stair railing is broken", "big crack in the wall is getting wider",
            "the lift stops suddenly sometimes", "lift is out of service",
            "broken window glass with sharp edges", "deep pit dug near the gate without barricade",
            "ceiling plaster is swollen", "the staircase steps are broken"
        ],
        Water: [
            "drinking water is dirty", "drinking water smells bad", "worms found in the water cooler",
            "no water in the hostel since yesterday", "corridor is flooded after a pipe burst",
            "water leaking heavily from the ceiling", "overhead tank is overflowing continuously",
            "drinking water pipe is leaking"
        ],
        Sanitation: [
            "sewage is overflowing near the canteen", "found insects in the canteen food",
            "canteen is serving stale food", "drain water is coming into the hostel",
            "floor is slippery and people slipped", "toilet is overflowing",
            "rats in the mess kitchen", "mosquito breeding and many dengue cases"
        ]
    },

    ordinary: {
        Electrical: [
            "fan is not working", "the fan is very slow", "fan makes a clicking noise",
            "tube light is flickering", "bulb is fused", "light burnt out in the corridor",
            "ac is not cooling", "ac remote is missing", "ac is dripping a little",
            "the lights are too dim", "charging point does not work", "loose plug point",
            "switch is hard to press", "need more charging points in the library",
            "lights are left on all night", "the room is too hot because the fan is slow"
        ],
        "IT & Equipment": [
            "projector is not turning on", "projector colours look red", "projector remote battery is dead",
            "wifi is slow", "wifi keeps disconnecting", "computer does not start",
            "lab computers are slow", "keyboard keys are stuck", "mouse is not working",
            "printer has a paper jam", "speaker is not loud enough", "mic has a crackling sound",
            "smart board touch is not working", "hdmi cable is missing", "software license expired on lab systems",
            "the website is blocked by the firewall", "the system crashes when opening the ide",
            "monitor screen has lines"
        ],
        Furniture: [
            "the lab stool is short",
            "table has gum stuck under it",
            "chair is broken", "chair leg came off", "bench is shaky", "desk is scratched",
            "table has a loose screw", "not enough chairs in the class", "the seat cushion is torn",
            "cupboard door does not close", "locker is jammed", "locker key is lost",
            "this chair hurts my back", "a nail came out of the bench", "students stuck chewing gum under the desk",
            "table is wobbly", "one leg of the table is broken", "chair with a broken leg",
            "stool has a broken leg", "arm of the chair is broken", "back of the bench is broken",
            "desk leg snapped", "the arm rest came off"
        ],
        Water: [
            "tap is dripping", "tap handle is loose", "water pressure is low",
            "water cooler is not cooling", "water cooler takes too long to fill bottles",
            "tap does not close fully", "small leak under the sink", "sink is slow to drain"
        ],
        Sanitation: [
            "washroom is dirty", "no soap in the washroom", "no tissue paper",
            "dustbin is full", "classroom was not swept", "bad smell in the washroom",
            "flush does not work", "dust on the desks", "cobwebs in the corner",
            "garbage not collected today", "need more dustbins", "floor needs mopping",
            "students are smoking cigarettes in the washroom"
        ],
        Infrastructure: [
            "wire mesh on the window is torn",
            "window curtain fell down",
            "the class clock fell",
            "students stuck posters on the wall",
            "hole in the net of the volleyball court",
            "the door is stuck", "door jams when it rains",
            "paint is peeling off the wall", "paint is falling off", "door does not close properly",
            "door handle is loose", "the door is stuck and hard to open", "window is stuck",
            "window latch is broken", "blinds are torn", "whiteboard is stained",
            "notice board has old posters", "posters stuck on the wall need removing",
            "clock on the wall stopped", "the clock fell down", "wall has scribbles",
            "floor tile is chipped", "lift is slow", "lift button light does not work",
            "badminton net is torn", "basketball hoop is bent", "someone locked the classroom before our lecture",
            "the room was locked so class was cancelled", "gate opens late in the morning"
        ],
        Other: [
            "my bag was left behind in the lab",
            "a cat sleeps in the classroom", "a stray cat comes to the canteen", "cat is in the corridor",
            "pigeons sit on the window", "puppies near the parking area", "a dog is sleeping near the gate",
            "a squirrel got into the seminar hall", "ants near the dustbin",
            "there are lizards in the room", "birds made a nest in the ventilator", "spider on the ceiling",
            "no smoke or fire, just a broken fan",
            "blasting music at night",
            "there is dust everywhere",
            "the food in the canteen is expensive",
            "nobody is hurt, the chair just broke", "there is no fire, only a broken fan",
            "parking is always full", "students play loud music", "library is noisy",
            "library should open earlier", "canteen food is expensive", "canteen is too crowded at lunch",
            "people fight over seats in the library", "students rush for the bus and there is no space",
            "timetable was not shared", "fire drill timing was not announced",
            "blood donation camp posters need to be removed", "the event sound was too loud",
            "lost my id card", "left my bag in the classroom", "bus is late every day",
            "the garden needs watering", "please fire the canteen contractor, the service is bad",
            "exam stress is killing me",
            "the results came as a shock to all of us", "the surprise test shocked the whole class",
            "the fee hike was a shock",
            "mock drill on friday afternoon", "evacuation drill next week",
            "the fire drill took too long", "we want a workshop on fire safety",
            "students should be trained to use extinguishers",
            "please arrange first aid training",
            "cooking smell from the mess reaches the classrooms", "assignment deadline is killing us",
            "the match was a blast but they left trash", "this is a test report", "issue", "please fix this",
            "demo report", "demo report for testing the login", "sample issue to check the form",
            "testing if student reports are saved", "report about ownership of the hall", "hello"
        ]
    }
};
